const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/filesure_db';

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection with Error Handling
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });

// Helper to check DB connection status
const checkDBConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      error: "Database connection failed", 
      message: "Please ensure MongoDB is running on localhost:27017" 
    });
  }
  next();
};

// MongoDB Schema
const companySchema = new mongoose.Schema({
  CIN: { type: String, unique: true },
  COMPANY_NAME: String,
  STATUS: String,
  STATE: String, // mapped from ROC/State
  REGISTRATION_ID: Date,
  MANAGEMENT_EMAIL: String,
  is_email_valid: Boolean,
  PAID_UP_CAPITAL: Number,
  LAST_FILING_DATE: Date
});

const Company = mongoose.model('Company', companySchema);

/**
 * GET /companies
 * Fetch list of companies with optional search, status, state filters and pagination.
 */
app.get('/companies', checkDBConnection, async (req, res) => {
  try {
    const { search, status, state, page = 1, limit = 10 } = req.query;
    const query = {};

    // Search by CIN or Name
    if (search) {
      query.$or = [
        { CIN: { $regex: search, $options: 'i' } },
        { COMPANY_NAME: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by Status (Exact but case-insensitive)
    if (status) {
      query.STATUS = { $regex: new RegExp(`^${status}$`, 'i') };
    }

    // Filter by State (Regex search)
    if (state) {
      query.STATE = { $regex: state, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const companies = await Company.find(query)
      .skip(skip)
      .limit(parseInt(limit));

    const totalCount = await Company.countDocuments(query);

    res.json({
      data: companies,
      pagination: {
        total: totalCount,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(totalCount / parseInt(limit))
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /companies/summary
 * Fetch summary statistics grouped by actual status values.
 */
app.get('/companies/summary', checkDBConnection, async (req, res) => {
  try {
    const stats = await Company.aggregate([
      {
        $group: {
          _id: "$STATUS",
          count: { $sum: 1 }
        }
      }
    ]);

    const result = { TOTAL: 0 };
    stats.forEach(item => {
        const label = item._id ? item._id.toUpperCase().replace(/\s+/g, '_') : 'UNKNOWN';
        result[label] = item.count;
        result.TOTAL += item.count;
    });

    res.json(result);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /companies/:id
 * Fetch a single company by its CIN.
 */
app.get('/companies/:id', checkDBConnection, async (req, res) => {
  try {
    const company = await Company.findOne({ CIN: req.params.id });
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }
    res.json(company);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
