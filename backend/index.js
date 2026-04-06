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

// MongoDB Schema
const companySchema = new mongoose.Schema({
  CIN: { type: String, unique: true, required: true },
  COMPANY_NAME: { type: String, required: true },
  ROC: String,
  REGISTRATION_ID: Date,
  MANAGEMENT_EMAIL: String,
  STATUS: String,
  PAID_UP_CAPITAL: Number,
  LAST_FILING_DATE: Date,
  ADDRESS: String
});

const Company = mongoose.model('Company', companySchema);

// Connection
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Endpoints

/**
 * GET /companies
 * Fetch list of companies with optional search and pagination.
 */
app.get('/companies', async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { CIN: { $regex: search, $options: 'i' } },
        { COMPANY_NAME: { $regex: search, $options: 'i' } }
      ];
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
 * Fetch summary statistics (Active Companies vs Inactive Companies).
 */
app.get('/companies/summary', async (req, res) => {
  try {
    const summary = await Company.aggregate([
      {
        $group: {
          _id: "$STATUS",
          count: { $sum: 1 }
        }
      }
    ]);

    // Reshape summary for easier frontend consumption
    const result = {
      ACTIVE: 0,
      INACTIVE: 0,
      TOTAL: 0
    };

    summary.forEach(item => {
        if (item._id) {
            result[item._id.toUpperCase()] = item.count;
            result.TOTAL += item.count;
        }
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
app.get('/companies/:id', async (req, res) => {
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
