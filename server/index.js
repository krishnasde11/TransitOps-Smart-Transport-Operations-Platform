const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { pool } = require('./db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/vehicles', require('./routes/vehicles'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/maintenance', require('./routes/maintenance'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/fuel', require('./routes/fuel'));

// Basic Health Check Route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'TransitOps API is running' });
});

// Database Auto-Seeder for MVP Demo Accounts
const seedDemoAccounts = async () => {
  try {
    const result = await pool.query('SELECT COUNT(*) FROM users');
    const count = parseInt(result.rows[0].count, 10);
    
    if (count === 0) {
      console.log('Database is empty. Seeding demo accounts...');
      
      const accounts = [
        { email: 'manager@transitops.com', role: 'Fleet Manager' },
        { email: 'driver@transitops.com', role: 'Driver' },
        { email: 'safety@transitops.com', role: 'Safety Officer' },
        { email: 'finance@transitops.com', role: 'Financial Analyst' }
      ];

      // Hashed password for 'password123'
      const hash = '$2b$10$BHc29UrjfKYWee/nHONsNeACimrTkRIZmhMHoC1YHrzV3kBOsssey';

      for (const acc of accounts) {
        await pool.query(
          'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)',
          [acc.email, hash, acc.role]
        );
      }
      console.log('Demo accounts seeded successfully.');
    }
  } catch (err) {
    console.error('Error seeding demo accounts:', err);
  }
};

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await seedDemoAccounts();
});
