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
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, vehicle_id: 1, registration_number: 'TRK-101', name_model: 'Volvo VNL 860', type: 'Fuel', amount: 450, date: '2026-07-11', description: 'Diesel refill at station 42' },
        { id: 2, vehicle_id: 3, registration_number: 'TRK-303', name_model: 'Freightliner Cascadia', type: 'Maintenance', amount: 1200, date: '2026-07-10', description: 'Engine Tune-up' },
        { id: 3, vehicle_id: 2, registration_number: 'VAN-202', name_model: 'Ford Transit 350', type: 'Tolls', amount: 15.50, date: '2026-07-09', description: 'Highway 5 Toll' }
      ]);
    }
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
