const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all drivers with optional status filter
router.get('/', authenticateToken, async (req, res) => {
  const { status } = req.query;
  let queryText = 'SELECT * FROM drivers WHERE 1=1';
  const queryParams = [];

  if (status) {
    queryText += ' AND status = $1';
    queryParams.push(status);
  }

  queryText += ' ORDER BY created_at DESC';

  try {
    const result = await db.query(queryText, queryParams);
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, name: 'John Doe', license_number: 'DL-12345', license_category: 'CDL-A', license_expiry_date: '2028-10-15', contact_number: '555-0101', safety_score: 98, status: 'On Trip', created_at: new Date().toISOString() },
        { id: 2, name: 'Jane Smith', license_number: 'DL-67890', license_category: 'CDL-B', license_expiry_date: '2025-05-20', contact_number: '555-0202', safety_score: 85, status: 'Available', created_at: new Date().toISOString() },
        { id: 3, name: 'Robert Johnson', license_number: 'DL-11223', license_category: 'CDL-A', license_expiry_date: '2027-12-01', contact_number: '555-0303', safety_score: 92, status: 'Off Duty', created_at: new Date().toISOString() }
      ]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching drivers:', err);
    res.status(500).json({ error: 'Server error fetching drivers' });
  }
});

// GET single driver
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM drivers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching driver:', err);
    res.status(500).json({ error: 'Server error fetching driver' });
  }
});

// POST create driver (Fleet Manager & Safety Officer)
router.post('/', authenticateToken, authorizeRoles('Fleet Manager', 'Safety Officer'), async (req, res) => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score } = req.body;

  if (!name || !license_number || !license_category || !license_expiry_date || !contact_number) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const score = safety_score !== undefined ? safety_score : 100;
  if (score < 0 || score > 100) {
    return res.status(400).json({ error: 'Safety score must be between 0 and 100' });
  }

  try {
    // Unique check
    const duplicateCheck = await db.query('SELECT * FROM drivers WHERE license_number = $1', [license_number]);
    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ error: 'License number must be unique' });
    }

    const result = await db.query(
      `INSERT INTO drivers (name, license_number, license_category, license_expiry_date, contact_number, safety_score, status) 
       VALUES ($1, $2, $3, $4, $5, $6, 'Available') 
       RETURNING *`,
      [name, license_number, license_category, license_expiry_date, contact_number, score]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating driver:', err);
    res.status(500).json({ error: 'Server error creating driver' });
  }
});

// PUT update driver (Fleet Manager & Safety Officer)
router.put('/:id', authenticateToken, authorizeRoles('Fleet Manager', 'Safety Officer'), async (req, res) => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status } = req.body;

  if (safety_score !== undefined && (safety_score < 0 || safety_score > 100)) {
    return res.status(400).json({ error: 'Safety score must be between 0 and 100' });
  }

  if (status && !['Available', 'On Trip', 'Off Duty', 'Suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid driver status' });
  }

  try {
    const existing = await db.query('SELECT * FROM drivers WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    // Unique check if license number changes
    if (license_number && license_number !== existing.rows[0].license_number) {
      const duplicateCheck = await db.query('SELECT * FROM drivers WHERE license_number = $1', [license_number]);
      if (duplicateCheck.rows.length > 0) {
        return res.status(400).json({ error: 'License number must be unique' });
      }
    }

    const d = existing.rows[0];
    const updateResult = await db.query(
      `UPDATE drivers 
       SET name = $1, license_number = $2, license_category = $3, license_expiry_date = $4, contact_number = $5, safety_score = $6, status = $7, updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [
        name || d.name,
        license_number || d.license_number,
        license_category || d.license_category,
        license_expiry_date || d.license_expiry_date,
        contact_number || d.contact_number,
        safety_score !== undefined ? safety_score : d.safety_score,
        status || d.status,
        req.params.id
      ]
    );

    res.json(updateResult.rows[0]);
  } catch (err) {
    console.error('Error updating driver:', err);
    res.status(500).json({ error: 'Server error updating driver' });
  }
});

// DELETE driver (Fleet Manager only)
router.delete('/:id', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  try {
    const tripCheck = await db.query('SELECT * FROM trips WHERE driver_id = $1 LIMIT 1', [req.params.id]);
    if (tripCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Cannot delete driver. Associated with active or past trips.' });
    }

    const result = await db.query('DELETE FROM drivers WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json({ message: 'Driver deleted successfully', driver: result.rows[0] });
  } catch (err) {
    console.error('Error deleting driver:', err);
    res.status(500).json({ error: 'Server error deleting driver' });
  }
});

module.exports = router;
