import pandas as pd
from pymongo import MongoClient, ASCENDING
import re
from datetime import datetime
import os

# Configuration
MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "filesure_db"
COLLECTION_NAME = "companies"
CSV_PATH = "data/companies.csv"

def clean_email(email):
    """Cleans email and returns (cleaned_email, is_valid)."""
    if pd.isna(email) or not email:
        return None, False
    
    # Remove spaces and trailing dots
    email = str(email).replace(" ", "").strip().rstrip(".")
    
    # Validation Regex
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    is_valid = re.match(pattern, email) is not None
    return email, is_valid

def clean_capital(capital_str):
    """Strips currency symbols, commas, and converts to float."""
    if pd.isna(capital_str) or not capital_str:
        return 0.0
    clean_str = re.sub(r'[₹,Rs\.\s]', '', str(capital_str))
    try:
        return float(clean_str)
    except ValueError:
        return 0.0

def format_date(date_str):
    """Converts various date formats to ISO 8601 (YYYY-MM-DD)."""
    if pd.isna(date_str) or not date_str:
        return None
    date_str = str(date_str).strip()
    formats = ["%d-%m-%Y", "%d/%m/%Y", "%m/%d/%Y", "%Y/%m/%d", "%Y-%m-%d"]
    for fmt in formats:
        try:
            dt = datetime.strptime(date_str, fmt)
            return dt.isoformat()
        except ValueError:
            continue
    return None

def ingest_data():
    try:
        if not os.path.exists(CSV_PATH):
            print(f"CSV file not found at {CSV_PATH}")
            return

        # 1. Read CSV
        print(f"Reading CSV from {CSV_PATH}...")
        df = pd.read_csv(CSV_PATH)
        
        column_map = {
            'cin': 'CIN', 'company_name': 'COMPANY_NAME', 'status': 'STATUS',
            'incorporation_date': 'REGISTRATION_ID', 'paid_up_capital': 'PAID_UP_CAPITAL',
            'last_filing_date': 'LAST_FILING_DATE', 'email': 'MANAGEMENT_EMAIL', 'state': 'STATE'
        }
        df = df.rename(columns=column_map)

        # 2. Data Cleaning & Transformation
        print("Starting data cleaning...")
        
        # Filter out records without CIN
        df = df.dropna(subset=['CIN'])

        # Title case names
        df['COMPANY_NAME'] = df['COMPANY_NAME'].apply(lambda x: str(x).title() if pd.notna(x) else x)
        
        # Clean Emails & Add Flag
        emails_info = df['MANAGEMENT_EMAIL'].apply(clean_email)
        df['MANAGEMENT_EMAIL'] = emails_info.apply(lambda x: x[0])
        df['is_email_valid'] = emails_info.apply(lambda x: x[1])
        
        # Clean Capital
        df['PAID_UP_CAPITAL'] = df['PAID_UP_CAPITAL'].apply(clean_capital)
        
        # Format dates
        df['REGISTRATION_ID'] = df['REGISTRATION_ID'].apply(format_date)
        df['LAST_FILING_DATE'] = df['LAST_FILING_DATE'].apply(format_date)
        
        # State cleaning
        df['STATE'] = df['STATE'].apply(lambda x: str(x).title() if pd.notna(x) else x)

        # 3. Connection to MongoDB
        print("Connecting to MongoDB...")
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        collection = db[COLLECTION_NAME]

        # 4. Prepare and Insert
        records = df.to_dict('records')
        
        if records:
            collection.delete_many({}) # Fresh start
            collection.insert_many(records)
            print(f"Successfully inserted {len(records)} records.")
        else:
            print("No valid records to insert.")

        # 5. Create Indexes
        collection.create_index([("CIN", ASCENDING)], unique=True)
        collection.create_index([("COMPANY_NAME", ASCENDING)])
        collection.create_index([("STATUS", ASCENDING)])
        collection.create_index([("STATE", ASCENDING)])
        
        print("Ingestion completed successfully!")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        if 'client' in locals():
            client.close()

if __name__ == "__main__":
    ingest_data()
