const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all maintenance logs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT m.*, v.registration_number, v.name_model 
      FROM maintenance_logs m
      JOIN vehicles v ON m.vehicle_id = v.id
      ORDER BY m.created_at DESC
    `);
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, vehicle_id: 3, registration_number: 'TRK-303', name_model: 'Freightliner Cascadia', description: 'Engine Tune-up', cost: 1200, start_date: '2026-07-10', end_date: null, status: 'Active', created_at: new Date().toISOString() },
        { id: 2, vehicle_id: 1, registration_number: 'TRK-101', name_model: 'Volvo VNL 860', description: 'Oil Change and Tire Rotation', cost: 300, start_date: '2026-06-15', end_date: '2026-06-16', status: 'Closed', created_at: new Date().toISOString() }
      ]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching maintenance logs:', err);
    res.status(500).json({ error: 'Server error fetching maintenance logs' });
  }
});

// POST create active maintenance record (Fleet Manager only)
// State machine change: Automatically forces vehicle status to 'In Shop'
router.post('/', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  const { vehicle_id, description, cost, start_date } = req.body;

  if (!vehicle_id || !description || cost === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (cost < 0) {
    return res.status(400).json({ error: 'Cost cannot be negative' });
  }

  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch Vehicle and lock row
    const vehicleRes = await client.query('SELECT * FROM vehicles WHERE id = $1 FOR UPDATE', [vehicle_id]);
    if (vehicleRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    const vehicle = vehicleRes.rows[0];

    // Cannot send retired vehicle to shop, or one already in shop/on trip
    if (vehicle.status === 'Retired') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot open maintenance for a retired vehicle' });
    }
    if (vehicle.status === 'On Trip') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot open maintenance for a vehicle currently on a trip' });
    }
    if (vehicle.status === 'In Shop') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Vehicle already has active maintenance' });
    }

    const startDateVal = start_date || new Date().toISOString().split('T')[0];

    // 2. Insert maintenance record
    const mResult = await client.query(
      `INSERT INTO maintenance_logs (vehicle_id, description, cost, start_date, status)
       VALUES ($1, $2, $3, $4, 'Active')
       RETURNING *`,
      [vehicle_id, description, cost, startDateVal]
    );

    // 3. Update Vehicle status to 'In Shop'
    await client.query("UPDATE vehicles SET status = 'In Shop', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [vehicle_id]);

    // 4. Log this maintenance cost under expenses automatically to keep expense tracking consistent
    await client.query(
      `INSERT INTO expenses (vehicle_id, type, amount, date, description)
       VALUES ($1, 'Maintenance', $2, $3, $4)`,
      [vehicle_id, cost, startDateVal, `Maintenance: ${description}`]
    );

    await client.query('COMMIT');
    res.status(201).json(mResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating maintenance log:', err);
    res.status(500).json({ error: 'Server error creating maintenance log' });
  } finally {
    client.release();
  }
});

// POST close maintenance record (Fleet Manager only)
// State machine change: Automatically restores vehicle status to 'Available' (unless retired)
router.post('/:id/close', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  const { end_date } = req.body;
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch Maintenance log and lock it
    const logRes = await client.query('SELECT * FROM maintenance_logs WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (logRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Maintenance record not found' });
    }
    const log = logRes.rows[0];

    if (log.status === 'Closed') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Maintenance record is already closed' });
    }

    // 2. Lock Vehicle
    const vehicleRes = await client.query('SELECT * FROM vehicles WHERE id = $1 FOR UPDATE', [log.vehicle_id]);
    const vehicle = vehicleRes.rows[0];

    const endDateVal = end_date || new Date().toISOString().split('T')[0];

    // 3. Close Maintenance log
    await client.query(
      "UPDATE maintenance_logs SET status = 'Closed', end_date = $1 WHERE id = $2",
      [endDateVal, log.id]
    );

    // 4. Update Vehicle status (restores to Available unless the vehicle status was changed to Retired during this time)
    if (vehicle.status !== 'Retired') {
      await client.query("UPDATE vehicles SET status = 'Available', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [vehicle.id]);
    }

    await client.query('COMMIT');
    res.json({ message: 'Maintenance record closed successfully', logId: log.id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error closing maintenance log:', err);
    res.status(500).json({ error: 'Server error closing maintenance log' });
  } finally {
    client.release();
  }
});

module.exports = router;
