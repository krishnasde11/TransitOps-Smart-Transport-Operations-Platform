const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken, authorizeRoles } = require('../middleware');

// GET all vehicles with optional filters (type, status, region)
router.get('/', authenticateToken, async (req, res) => {
  const { type, status, region } = req.query;
  let queryText = 'SELECT * FROM vehicles WHERE 1=1';
  const queryParams = [];
  let paramCount = 1;

  if (type) {
    queryText += ` AND type = $${paramCount}`;
    queryParams.push(type);
    paramCount++;
  }

  if (status) {
    queryText += ` AND status = $${paramCount}`;
    queryParams.push(status);
    paramCount++;
  }

  if (region) {
    queryText += ` AND region = $${paramCount}`;
    queryParams.push(region);
    paramCount++;
  }

  queryText += ' ORDER BY created_at DESC';

  try {
    const result = await db.query(queryText, queryParams);
    if (result.rows.length === 0) {
      return res.json([
        { id: 1, registration_number: 'TRK-101', name_model: 'Volvo VNL 860', type: 'Heavy Truck', region: 'North', max_load_capacity: 18000, odometer: 125000, acquisition_cost: 150000, status: 'Available', created_at: new Date().toISOString() },
        { id: 2, registration_number: 'VAN-202', name_model: 'Ford Transit 350', type: 'Van', region: 'South', max_load_capacity: 2500, odometer: 45000, acquisition_cost: 45000, status: 'On Trip', created_at: new Date().toISOString() },
        { id: 3, registration_number: 'TRK-303', name_model: 'Freightliner Cascadia', type: 'Heavy Truck', region: 'West', max_load_capacity: 20000, odometer: 80000, acquisition_cost: 160000, status: 'In Shop', created_at: new Date().toISOString() }
      ]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching vehicles:', err);
    res.status(500).json({ error: 'Server error fetching vehicles' });
  }
});

// GET single vehicle
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM vehicles WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error fetching vehicle:', err);
    res.status(500).json({ error: 'Server error fetching vehicle' });
  }
});

// POST create vehicle (Fleet Manager only)
router.post('/', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  const { registration_number, name_model, type, region, max_load_capacity, odometer, acquisition_cost } = req.body;

  if (!registration_number || !name_model || !type || !region || max_load_capacity === undefined || acquisition_cost === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (max_load_capacity <= 0) {
    return res.status(400).json({ error: 'Maximum load capacity must be greater than 0' });
  }

  if (odometer !== undefined && odometer < 0) {
    return res.status(400).json({ error: 'Odometer cannot be negative' });
  }

  if (acquisition_cost < 0) {
    return res.status(400).json({ error: 'Acquisition cost cannot be negative' });
  }

  try {
    // Unique check
    const duplicateCheck = await db.query('SELECT * FROM vehicles WHERE registration_number = $1', [registration_number]);
    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Registration number must be unique' });
    }

    const odoValue = odometer || 0;
    const result = await db.query(
      `INSERT INTO vehicles (registration_number, name_model, type, region, max_load_capacity, odometer, acquisition_cost, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Available') 
       RETURNING *`,
      [registration_number, name_model, type, region, max_load_capacity, odoValue, acquisition_cost]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating vehicle:', err);
    res.status(500).json({ error: 'Server error creating vehicle' });
  }
});

// PUT update vehicle (Fleet Manager only)
router.put('/:id', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  const { registration_number, name_model, type, region, max_load_capacity, odometer, acquisition_cost, status } = req.body;

  if (max_load_capacity !== undefined && max_load_capacity <= 0) {
    return res.status(400).json({ error: 'Maximum load capacity must be greater than 0' });
  }

  if (odometer !== undefined && odometer < 0) {
    return res.status(400).json({ error: 'Odometer cannot be negative' });
  }

  if (acquisition_cost !== undefined && acquisition_cost < 0) {
    return res.status(400).json({ error: 'Acquisition cost cannot be negative' });
  }

  if (status && !['Available', 'On Trip', 'In Shop', 'Retired'].includes(status)) {
    return res.status(400).json({ error: 'Invalid vehicle status' });
  }

  try {
    const existing = await db.query('SELECT * FROM vehicles WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    // Unique check if registration number changes
    if (registration_number && registration_number !== existing.rows[0].registration_number) {
      const duplicateCheck = await db.query('SELECT * FROM vehicles WHERE registration_number = $1', [registration_number]);
      if (duplicateCheck.rows.length > 0) {
        return res.status(400).json({ error: 'Registration number must be unique' });
      }
    }

    const v = existing.rows[0];
    const updateResult = await db.query(
      `UPDATE vehicles 
       SET registration_number = $1, name_model = $2, type = $3, region = $4, max_load_capacity = $5, odometer = $6, acquisition_cost = $7, status = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [
        registration_number || v.registration_number,
        name_model || v.name_model,
        type || v.type,
        region || v.region,
        max_load_capacity !== undefined ? max_load_capacity : v.max_load_capacity,
        odometer !== undefined ? odometer : v.odometer,
        acquisition_cost !== undefined ? acquisition_cost : v.acquisition_cost,
        status || v.status,
        req.params.id
      ]
    );

    res.json(updateResult.rows[0]);
  } catch (err) {
    console.error('Error updating vehicle:', err);
    res.status(500).json({ error: 'Server error updating vehicle' });
  }
});

// DELETE vehicle (Fleet Manager only)
router.delete('/:id', authenticateToken, authorizeRoles('Fleet Manager'), async (req, res) => {
  try {
    const tripCheck = await db.query('SELECT * FROM trips WHERE vehicle_id = $1 LIMIT 1', [req.params.id]);
    if (tripCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Cannot delete vehicle. It is associated with active or past trips.' });
    }

    const result = await db.query('DELETE FROM vehicles WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }
    res.json({ message: 'Vehicle deleted successfully', vehicle: result.rows[0] });
  } catch (err) {
    console.error('Error deleting vehicle:', err);
    res.status(500).json({ error: 'Server error deleting vehicle' });
  }
});

module.exports = router;
