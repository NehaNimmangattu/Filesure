# Intern Assignment: Technical Q&A

### QUESTION 1 — DATABASE SCHEMA
**Q: How is your MongoDB collection structured? Why did you design it this way? What would need to change if the dataset size was 100x larger (10M records)?**

**A:** 
- **Structure**: I used a flat document schema where each company is a single document indexed by a unique `CIN` (Corporate Identification Number).
- **Rationale**: A flat structure is highly efficient for simple retrieval and search. MongoDB's BSON format is perfect for this as it allows for flexible schema while maintaining high read throughput.
- **Scalability (10M+ records)**: To handle 10 million records, I would:
    1.  **Horizontal Sharding**: Use MongoDB sharding with the `CIN` as a shard key to distribute data across multiple servers.
    2.  **Compound Text Indexing**: Implement `Atlas Search` (Lucene-based) or a compound index for fuzzy name searching.
    3.  **Projections**: Ensure the API only returns necessary fields (`CIN`, `COMPANY_NAME`, `STATUS`) to save network bandwidth.

---

### QUESTION 2 — DATA PIPELINE DECISIONS
**Q: Why did you choose this Python approach for cleaning? How did you handle malformed data? What did you discover as wrong (e.g., typos, anomalies)?**

**A:**
- **Approach**: I used `Pandas` for its powerful vectorized operations. It allows cleaning millions of rows in seconds without manual loops.
- **Malformed Data Handling**:
    - **Dates**: Used a multi-format regex parser to handle `DD-MM-YYYY`, `DD/MM/YYYY`, and `YYYY/MM/DD` simultaneously.
    - **Currency**: Sanitized `₹` and `Rs.` symbols with regex before numeric conversion.
    - **Emails**: Implemented a "cleaning pass" that removes white spaces and trailing dots (`.`) which common data entry errors.
- **Anomalies Found**: I discovered that the dataset had:
    1.  Multiple rows with empty `CIN` fields (which are critical for identity).
    2.  Emails with spaces inside them (e.g., `contact @ company.com`).
    3.  Inconsistent date formats even within the same column.

---

### QUESTION 3 — API STRUCTURE
**Q: Through your Node.js endpoint, how did your choice regarding statistics vs. record fetching affect the front-end?**

**A:**
- **Decision**: I implemented a separate `/companies/summary` endpoint for statistics and a paginated `/companies` endpoint for record fetching.
- **Frontend Effect**: 
    - **Speed**: The dashboard loads summary cards instantly without waiting for the full company list to fetch.
    - **Performance**: By using pagination (`limit` and `page` parameters), the browser DOM stays light as it only renders 10 records at a time, preventing memory lag even as the database grows.
    - **State Management**: The frontend can refresh stats independently of the table filters.

---

### QUESTION 4 — WHAT WAS WRONG?
**Q: What exactly went wrong during the cleanup? How did you solve it? (Be specific — a vague answer here tells me more than you think).**

**A:**
- **Specific Issue**: The most critical issue was "Data Shadowing". Some email fields had trailing dots or extra spaces, causing them to fail validation even if the core email was correct. 
- **The Solution**: 
    - Instead of just checking if an email is valid, I implemented a `clean_email()` function that first performs string normalization (lowercase, stripping, regex-based character removal) *before* the validation check.
    - For missing `CIN`s, I decided to **skip** the records entirely. In a real-world company registry, a record without a CIN is legally unidentified and should likely be logged for manual audit rather than silently indexed.
