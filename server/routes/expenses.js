const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all expenses
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT e.*, v.registration_number, v.name_model
      FROM expenses e
      JOIN vehicles v ON e.vehicle_id = v.id
      ORDER BY e.date DESC, e.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching expenses:', err);
    res.status(500).json({ error: 'Server error fetching expenses' });
  }
});

// POST create custom expense (Fleet Manager & Financial Analyst)
router.post('/', authenticateToken, authorizeRoles('Fleet Manager', 'Financial Analyst'), async (req, res) => {
  const { vehicle_id, trip_id, type, amount, date, description } = req.body;

  if (!vehicle_id || !type || amount === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (amount < 0) {
    return res.status(400).json({ error: 'Expense amount cannot be negative' });
  }

  const validTypes = ['Tolls', 'Maintenance', 'Fuel', 'Other'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Invalid expense type' });
  }

  try {
    // Check if vehicle exists
    const vehicleRes = await db.query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    const dateVal = date || new Date().toISOString().split('T')[0];

    const result = await db.query(
      `INSERT INTO expenses (vehicle_id, trip_id, type, amount, date, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [vehicle_id, trip_id || null, type, amount, dateVal, description || '']
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating expense:', err);
    res.status(500).json({ error: 'Server error creating expense' });
  }
});

// GET all fuel logs
router.get('/fuel', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT f.*, v.registration_number, v.name_model
      FROM fuel_logs f
      JOIN vehicles v ON f.vehicle_id = v.id
      ORDER BY f.date DESC, f.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching fuel logs:', err);
    res.status(500).json({ error: 'Server error fetching fuel logs' });
  }
});

// POST log fuel (Fleet Manager & Financial Analyst)
// Incurs a fuel log record and an automated expense record for consistency
router.post('/fuel', authenticateToken, authorizeRoles('Fleet Manager', 'Financial Analyst'), async (req, res) => {
  const { vehicle_id, liters, cost, date } = req.body;

  if (!vehicle_id || liters === undefined || cost === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (liters <= 0 || cost < 0) {
    return res.status(400).json({ error: 'Liters must be greater than 0, cost cannot be negative' });
  }

  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Check if vehicle exists
    const vehicleRes = await client.query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);
    if (vehicleRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    const dateVal = date || new Date().toISOString().split('T')[0];

    // 2. Insert fuel log
    const fuelResult = await client.query(
      `INSERT INTO fuel_logs (vehicle_id, liters, cost, date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [vehicle_id, liters, cost, dateVal]
    );

    // 3. Auto-insert general expense
    await client.query(
      `INSERT INTO expenses (vehicle_id, type, amount, date, description)
       VALUES ($1, 'Fuel', $2, $3, $4)`,
      [vehicle_id, cost, dateVal, `Fuel refuel: ${liters} liters`]
    );

    await client.query('COMMIT');
    res.status(201).json(fuelResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error logging fuel:', err);
    res.status(500).json({ error: 'Server error logging fuel' });
  } finally {
    client.release();
  }
});

// GET total operational cost per vehicle
router.get('/operational-cost/:vehicleId', authenticateToken, async (req, res) => {
  try {
    // operational cost is total cost of maintenance + fuel + other expenses
    const result = await db.query(
      `SELECT COALESCE(SUM(amount), 0) as total_operational_cost 
       FROM expenses 
       WHERE vehicle_id = $1`,
      [req.params.vehicleId]
    );
    res.json({ vehicle_id: req.params.vehicleId, total_operational_cost: result.rows[0].total_operational_cost });
  } catch (err) {
    console.error('Error calculating operational cost:', err);
    res.status(500).json({ error: 'Server error calculating operational cost' });
  }
});

module.exports = router;
