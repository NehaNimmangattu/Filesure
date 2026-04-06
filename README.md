# FileSure Company Registry Dashboard

A full-stack company registry dashboard built for the **FileSure Tech Operations & Support Intern** assignment. This project handles data ingestion, REST API development, and a frontend dashboard for exploration.

---

## 🏗️ Project Architecture

- **Ingestion Pipeline (Python)**: Cleans `data/companies.csv` using Pandas. Sanitizes currency, normalizes dates, and validates emails (adds an `is_email_valid` flag without removing records).
- **Backend API (Node.js)**: Express/Mongoose server. Provides filtered searching (status, state, name, CIN) and summary statistics.
- **Frontend Dashboard (Vanilla JS)**: A responsive dark-mode portal for visual data analysis.

---

## 🚀 Setup Instructions

### 1. Database
- Ensure MongoDB is running locally on `localhost:27017`.
- No database manual setup is required (handled by scripts).

### 2. Run Data Ingestion
Processes and loads the CSV into MongoDB.
```bash
py -m pip install pandas pymongo
py data/ingest.py
```

### 3. Run Backend API
```bash
cd backend
npm install
npm start
```
*Note: Ensure port 3000 is available.*

### 4. Run Frontend
Open the following file in your browser:
`frontend/index.html`

---

## 📡 API Endpoints

- **`GET /companies`**: Supports filters for `search`, `status`, `state`, `page`, and `limit`.
- **`GET /companies/:id`**: Fetch specific company by its CIN.
- **`GET /companies/summary`**: Returns total counts grouped by every status found in the database.

---

## ✨ Features Handled

- **Robust Date Cleaning**: Standardizes multiple date formats (`DD-MM-YYYY`, `MM/DD/YYYY`, `YYYY/MM/DD`).
- **Currency Normalization**: Strips `₹` and `Rs.` to store capital as a numeric float.
- **Email Validation**: Tags emails as valid/invalid based on standard RFC structures but preserves all records.
- **Fail-Safe Search**: Status and state filters are case-insensitive and support partial matches.
- **DB Connection Handling**: The API returns a clear error if MongoDB is disconnected.
