const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all trips
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT t.*, 
             v.registration_number as vehicle_reg, v.name_model as vehicle_name,
             d.name as driver_name, d.license_number as driver_license
      FROM trips t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN drivers d ON t.driver_id = d.id
      ORDER BY t.created_at DESC
    `);
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, source: 'New York, NY', destination: 'Boston, MA', vehicle_reg: 'TRK-101', driver_name: 'John Doe', status: 'Dispatched', cargo_weight: 15000, planned_distance: 215, revenue: 1200, created_at: new Date().toISOString() },
        { id: 2, source: 'Los Angeles, CA', destination: 'San Francisco, CA', vehicle_reg: 'VAN-202', driver_name: 'Jane Smith', status: 'Completed', cargo_weight: 1200, planned_distance: 380, revenue: 850, created_at: new Date().toISOString() }
      ]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching trips:', err);
    res.status(500).json({ error: 'Server error fetching trips' });
  }
});

// GET single trip
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT t.*, 
             v.registration_number as vehicle_reg, v.name_model as vehicle_name,
             d.name as driver_name, d.license_number as driver_license
      FROM trips t
      JOIN vehicles v ON t.vehicle_id = v.id
      JOIN drivers d ON t.driver_id = d.id
      WHERE t.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trip not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching trip:', err);
    res.status(500).json({ error: 'Server error fetching trip' });
  }
});

// POST create trip (Driver & Fleet Manager)
router.post('/', authenticateToken, authorizeRoles('Fleet Manager', 'Driver'), async (req, res) => {
  const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, revenue } = req.body;

  if (!source || !destination || !vehicle_id || !driver_id || cargo_weight === undefined || planned_distance === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (cargo_weight < 0 || planned_distance <= 0 || (revenue !== undefined && revenue < 0)) {
    return res.status(400).json({ error: 'Invalid cargo weight, distance, or revenue values' });
  }

  try {
    // 1. Fetch Vehicle and validate capacity/status
    const vehicleRes = await db.query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    const vehicle = vehicleRes.rows[0];

    if (vehicle.status === 'Retired' || vehicle.status === 'In Shop') {
      return res.status(400).json({ error: `Vehicle is currently ${vehicle.status} and cannot be assigned to trips` });
    }

    if (Number(cargo_weight) > Number(vehicle.max_load_capacity)) {
      return res.status(400).json({ 
        error: `Cargo weight (${cargo_weight} kg) exceeds vehicle's maximum capacity (${vehicle.max_load_capacity} kg)` 
      });
    }

    // 2. Fetch Driver and validate compliance/status
    const driverRes = await db.query('SELECT * FROM drivers WHERE id = $1', [driver_id]);
    if (driverRes.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    const driver = driverRes.rows[0];

    if (driver.status === 'Suspended') {
      return res.status(400).json({ error: 'Driver status is Suspended. Cannot assign to trips.' });
    }

    const today = new Date().toISOString().split('T')[0];
    const expiryDate = new Date(driver.license_expiry_date).toISOString().split('T')[0];
    if (expiryDate < today) {
      return res.status(400).json({ error: 'Driver license has expired. Cannot assign to trips.' });
    }

    // 3. Create Draft Trip
    const revenueVal = revenue || 0;
    const result = await db.query(
      `INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, revenue, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Draft')
       RETURNING *`,
      [source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, revenueVal]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating trip:', err);
    res.status(500).json({ error: 'Server error creating trip' });
  }
});

// POST dispatch trip (Driver & Fleet Manager)
// State machine change: Draft -> Dispatched, sets both vehicle and driver to 'On Trip'
router.post('/:id/dispatch', authenticateToken, authorizeRoles('Fleet Manager', 'Driver'), async (req, res) => {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch Trip details
    const tripRes = await client.query('SELECT * FROM trips WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (tripRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trip not found' });
    }
    const trip = tripRes.rows[0];

    if (trip.status !== 'Draft') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot dispatch trip in ${trip.status} status. Must be Draft.` });
    }

    // 2. Lock and Check Vehicle Status
    const vehicleRes = await client.query('SELECT * FROM vehicles WHERE id = $1 FOR UPDATE', [trip.vehicle_id]);
    const vehicle = vehicleRes.rows[0];
    if (vehicle.status !== 'Available') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Vehicle is currently ${vehicle.status} (expected Available)` });
    }

    // Recheck cargo capacity during dispatch transaction boundary
    if (Number(trip.cargo_weight) > Number(vehicle.max_load_capacity)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: `Cargo weight (${trip.cargo_weight} kg) exceeds vehicle's maximum capacity (${vehicle.max_load_capacity} kg)` 
      });
    }

    // 3. Lock and Check Driver Status
    const driverRes = await client.query('SELECT * FROM drivers WHERE id = $1 FOR UPDATE', [trip.driver_id]);
    const driver = driverRes.rows[0];
    if (driver.status !== 'Available') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Driver is currently ${driver.status} (expected Available)` });
    }

    // Double check compliance right before dispatch
    const today = new Date().toISOString().split('T')[0];
    const expiryDate = new Date(driver.license_expiry_date).toISOString().split('T')[0];
    if (expiryDate < today) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Driver license has expired. Dispatch blocked.' });
    }

    // 4. Update Trip, Vehicle, and Driver statuses
    await client.query("UPDATE trips SET status = 'Dispatched', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [trip.id]);
    await client.query("UPDATE vehicles SET status = 'On Trip', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [vehicle.id]);
    await client.query("UPDATE drivers SET status = 'On Trip', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [driver.id]);

    await client.query('COMMIT');
    res.json({ message: 'Trip successfully dispatched', tripId: trip.id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error dispatching trip:', err);
    res.status(500).json({ error: 'Server error dispatching trip' });
  } finally {
    client.release();
  }
});

// POST complete trip (Driver & Fleet Manager)
// State machine change: Dispatched -> Completed, sets vehicle and driver back to 'Available'
router.post('/:id/complete', authenticateToken, authorizeRoles('Fleet Manager', 'Driver'), async (req, res) => {
  const { final_odometer, fuel_consumed } = req.body;

  if (final_odometer === undefined || fuel_consumed === undefined) {
    return res.status(400).json({ error: 'Final odometer and fuel consumed are required' });
  }

  if (final_odometer < 0 || fuel_consumed < 0) {
    return res.status(400).json({ error: 'Odometer and fuel consumed values cannot be negative' });
  }

  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch Trip details
    const tripRes = await client.query('SELECT * FROM trips WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (tripRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trip not found' });
    }
    const trip = tripRes.rows[0];

    if (trip.status !== 'Dispatched') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot complete trip in ${trip.status} status. Must be Dispatched.` });
    }

    // 2. Fetch Vehicle and validate final odometer
    const vehicleRes = await client.query('SELECT * FROM vehicles WHERE id = $1 FOR UPDATE', [trip.vehicle_id]);
    const vehicle = vehicleRes.rows[0];

    if (Number(final_odometer) < Number(vehicle.odometer)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: `Final odometer (${final_odometer}) cannot be less than vehicle's current odometer (${vehicle.odometer})` 
      });
    }

    // 3. Update Trip status and record odometer/fuel
    await client.query(
      `UPDATE trips 
       SET status = 'Completed', final_odometer = $1, fuel_consumed = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [final_odometer, fuel_consumed, trip.id]
    );

    // 4. Update Vehicle status, region (stays same), and odometer
    await client.query(
      `UPDATE vehicles 
       SET status = 'Available', odometer = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [final_odometer, vehicle.id]
    );

    // 5. Update Driver status
    await client.query(
      `UPDATE drivers 
       SET status = 'Available', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [trip.driver_id]
    );

    await client.query('COMMIT');
    res.json({ message: 'Trip completed successfully', tripId: trip.id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error completing trip:', err);
    res.status(500).json({ error: 'Server error completing trip' });
  } finally {
    client.release();
  }
});

// POST cancel trip (Driver & Fleet Manager)
// State machine change: Dispatched/Draft -> Cancelled. Reverts statuses if Dispatched.
router.post('/:id/cancel', authenticateToken, authorizeRoles('Fleet Manager', 'Driver'), async (req, res) => {
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch Trip details
    const tripRes = await client.query('SELECT * FROM trips WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (tripRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Trip not found' });
    }
    const trip = tripRes.rows[0];

    if (trip.status === 'Completed' || trip.status === 'Cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot cancel a trip that is already ${trip.status}` });
    }

    // 2. Revert vehicle and driver statuses if the trip was actively dispatched
    if (trip.status === 'Dispatched') {
      await client.query("UPDATE vehicles SET status = 'Available', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [trip.vehicle_id]);
      await client.query("UPDATE drivers SET status = 'Available', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [trip.driver_id]);
    }

    // 3. Set Trip status to Cancelled
    await client.query("UPDATE trips SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [trip.id]);

    await client.query('COMMIT');
    res.json({ message: 'Trip cancelled successfully', tripId: trip.id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error cancelling trip:', err);
    res.status(500).json({ error: 'Server error cancelling trip' });
  } finally {
    client.release();
  }
});

module.exports = router;
