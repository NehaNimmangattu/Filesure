# FileSure Company Registry Dashboard

A powerful full-stack company registry dashboard built for the **FileSure Tech Operations & Support Intern** assignment. This project includes a data ingestion pipeline, a Node.js REST API, and a premium frontend interface for real-time company data exploration.

---

## 🏗️ Project Architecture

- **Data Ingestion (Python)**: Uses `Pandas` for vectorized data cleaning and `PyMongo` for ingestion. Handles multiple date formats, currency sanitization, and email structure validation.
- **Backend API (Node.js)**: An `Express` server with `Mongoose` schema management. Supports paginated search, record-level fetching, and aggregate statistics.
- **Frontend Dashboard (Vanilla JS)**: A state-of-the-art dark-mode dashboard with glassmorphism design, debounced search, and responsive layout.

---

## 🚀 Setup Instructions

### 1. MongoDB Connection
Ensure MongoDB is installed and running on your local machine.
- **Default Connection**: `mongodb://localhost:27017`
- **Database Name**: `filesure_db`
- No further configuration is required as both the backend and ingestion script use the same default URI.

### 2. Run Data Ingestion (Python)
This script cleans the `data/companies.csv` and loads it into MongoDB.
```bash
# Install dependencies
py -m pip install pandas pymongo

# Run Ingestion
py data/ingest.py
```

### 3. Run Backend API (Node.js)
```bash
cd backend
npm install
npm start
```
The server will start on `http://localhost:3000`.

### 4. Open Frontend Dashboard
Simply open the following file in any browser (Chrome recommended):
`frontend/index.html`

---

## 📡 API Endpoints

- **`GET /companies`**: Search and discover company records.
  - **Params**: `search` (Search by CIN or Name), `page`, `limit`.
- **`GET /companies/:id`**: Fetch a single company record by its CIN.
- **`GET /companies/summary`**: Get real-time statistics (Active vs. Total counts).

---

## ✨ Assumptions & Edge Cases Handled

- **Malformed Emails**: Cleaned trailing dots (e.g., `outlook.com..`) and removed spaces within addresses (e.g., `contact @ company.com`).
- **Currency Sanitization**: Correctly parses symbols (`₹`, `Rs.`) and commas before processing paid-up capital as a numeric value.
- **Date Inconsistency**: Implemented a multi-format date parser capable of handling `DD-MM-YYYY`, `MM/DD-YYYY`, and `YYYY/MM/DD` formats simultaneously.
- **Incomplete Records**: Skipped records without a `CIN` to ensure data integrity, as `CIN` is the unique identifier for the registry.

---

## 👨‍💻 Intern Q&A Summary
*A full technical explanation of the schema design, Python cleaning decisions, and API structure can be found in the attached INTERN_QA.md file.*
