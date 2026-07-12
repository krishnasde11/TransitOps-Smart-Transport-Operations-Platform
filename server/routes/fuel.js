const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all fuel logs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT f.*, v.registration_number, v.name_model
      FROM fuel_logs f
      JOIN vehicles v ON f.vehicle_id = v.id
      ORDER BY f.date DESC, f.created_at DESC
    `);
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, vehicle_id: 1, registration_number: 'TRK-101', name_model: 'Volvo VNL 860', liters: 150, cost: 450, date: '2026-07-11', created_at: new Date().toISOString() },
        { id: 2, vehicle_id: 2, registration_number: 'VAN-202', name_model: 'Ford Transit 350', liters: 50, cost: 150, date: '2026-07-09', created_at: new Date().toISOString() }
      ]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching fuel logs:', err);
    res.status(500).json({ error: 'Server error fetching fuel logs' });
  }
});

// POST log fuel (Fleet Manager & Financial Analyst)
// Incurs a fuel log record and an automated expense record for consistency
router.post('/', authenticateToken, authorizeRoles('Fleet Manager', 'Financial Analyst'), async (req, res) => {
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

module.exports = router;
