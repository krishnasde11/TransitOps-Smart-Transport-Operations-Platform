const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware');

// GET dashboard KPIs
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // MOCK DATA FOR PRESENTATION
    return res.json({
      activeVehicles: 42,
      availableVehicles: 15,
      vehiclesInMaintenance: 4,
      activeTrips: 38,
      pendingTrips: 12,
      driversOnDuty: 40,
      fleetUtilization: 82.5
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    res.status(500).json({ error: 'Server error fetching dashboard stats' });
  }
});

// GET vehicle performance reports & analytics (operational costs, fuel efficiency, and ROI)
router.get('/analytics', authenticateToken, async (req, res) => {
  try {
    // MOCK DATA FOR PRESENTATION
    return res.json([
      { id: 1, registration_number: 'TRK-101', region: 'North', acquisition_cost: 150000, name_model: 'Volvo VNL 860', total_maintenance: 1200, total_fuel: 4500, total_revenue: 15000, total_operational_cost: 5700, type: 'Heavy Truck', fuel_efficiency: 4.2, roi: 0.062 },
      { id: 2, registration_number: 'TRK-303', region: 'West', acquisition_cost: 160000, name_model: 'Freightliner Cascadia', total_maintenance: 800, total_fuel: 3200, total_revenue: 12000, total_operational_cost: 4000, type: 'Heavy Truck', fuel_efficiency: 4.5, roi: 0.050 },
      { id: 3, registration_number: 'VAN-202', region: 'South', acquisition_cost: 45000, name_model: 'Ford Transit 350', total_maintenance: 300, total_fuel: 900, total_revenue: 4000, total_operational_cost: 1200, type: 'Van', fuel_efficiency: 8.5, roi: 0.062 },
      { id: 4, registration_number: 'VAN-404', region: 'East', acquisition_cost: 50000, name_model: 'Mercedes Sprinter', total_maintenance: 450, total_fuel: 1100, total_revenue: 5500, total_operational_cost: 1550, type: 'Van', fuel_efficiency: 8.1, roi: 0.079 }
    ]);
  } catch (err) {
    console.error('Error fetching analytics report:', err);
    res.status(500).json({ error: 'Server error fetching analytics report' });
  }
});

module.exports = router;
