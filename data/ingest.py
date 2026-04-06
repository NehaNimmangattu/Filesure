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
    """Cleans email by removing spaces and trailing dots."""
    if pd.isna(email) or not email:
        return None
    email = str(email).replace(" ", "").strip()
    email = email.rstrip(".")
    # Basic validation
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if re.match(pattern, email):
        return email
    return None

def clean_capital(capital_str):
    """Strips currency symbols, commas, and converts to float."""
    if pd.isna(capital_str) or not capital_str:
        return 0.0
    # Remove ₹, Rs., commas, and spaces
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
    # List of possible formats seen in data
    # 01-01-2014, 03/07/2012, 11/16/2011, 2012/07/05
    formats = [
        "%d-%m-%Y", 
        "%d/%m/%Y", 
        "%m/%d/%Y", 
        "%Y/%m/%d", 
        "%Y-%m-%d"
    ]
    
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
        
        # Normalize column names to match the script's expectations
        # (The user-provided ones were lowercase)
        column_map = {
            'cin': 'CIN',
            'company_name': 'COMPANY_NAME',
            'status': 'STATUS',
            'incorporation_date': 'REGISTRATION_ID',
            'paid_up_capital': 'PAID_UP_CAPITAL',
            'last_filing_date': 'LAST_FILING_DATE',
            'email': 'MANAGEMENT_EMAIL',
            'state': 'ROC' # mapping state to ROC for now as per requirement
        }
        df = df.rename(columns=column_map)

        # 2. Data Cleaning & Transformation
        print("Starting data cleaning...")
        
        # Filter out records without CIN
        initial_count = len(df)
        df = df.dropna(subset=['CIN'])
        df['CIN'] = df['CIN'].astype(str).str.strip()
        df = df[df['CIN'] != ""]
        print(f"Removed {initial_count - len(df)} records due to missing CIN.")

        # Title case names
        df['COMPANY_NAME'] = df['COMPANY_NAME'].apply(lambda x: str(x).title() if pd.notna(x) else x)
        
        # Clean Emails
        df['MANAGEMENT_EMAIL'] = df['MANAGEMENT_EMAIL'].apply(clean_email)
        
        # Clean Capital
        df['PAID_UP_CAPITAL'] = df['PAID_UP_CAPITAL'].apply(clean_capital)
        
        # Format dates
        df['REGISTRATION_ID'] = df['REGISTRATION_ID'].apply(format_date)
        df['LAST_FILING_DATE'] = df['LAST_FILING_DATE'].apply(format_date)
        
        # ROC (State) cleaning
        df['ROC'] = df['ROC'].apply(lambda x: str(x).title() if pd.notna(x) else x)

        # 3. Connection to MongoDB
        print("Connecting to MongoDB...")
        client = MongoClient(MONGO_URI)
        db = client[DB_NAME]
        collection = db[COLLECTION_NAME]

        # 4. Prepare and Insert
        records = df.to_dict('records')
        # Final filter: remove records where email cleaning failed if it's a hard requirement
        # For this task, we'll keep them but log the invalid ones if needed.
        # But image 3 says "Field-level validation: Ensure Management Email follows a valid email structure"
        records = [r for r in records if r['MANAGEMENT_EMAIL'] is not None]
        print(f"Final valid records to insert: {len(records)}")

        if records:
            collection.delete_many({}) # Clear for fresh start
            collection.insert_many(records)
            print(f"Successfully inserted {len(records)} records.")
        else:
            print("No valid records to insert.")

        # 5. Create Indexes
        collection.create_index([("CIN", ASCENDING)], unique=True)
        collection.create_index([("COMPANY_NAME", ASCENDING)])
        collection.create_index([("STATUS", ASCENDING)])
        
        print("Process completed.")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        if 'client' in locals():
            client.close()

if __name__ == "__main__":
    ingest_data()
