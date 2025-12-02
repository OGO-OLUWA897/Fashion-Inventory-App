import pandas as pd
from pymongo import MongoClient
import os
from dotenv import load_dotenv
# FIX: Import timezone object for compatibility with older Python versions
from datetime import datetime, timezone 
import time 

# --- Configuration ---
load_dotenv()
MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = "fashion_inventory"
CSV_FILE_PATH = "zara.csv" 

# Define the target field mapping. Keys match the cleaned CSV headers, values are the MongoDB field names.
FIELD_MAPPING = {
    'sku': 'product_id',              
    'name': 'name',                   
    'product category': 'category',   
    'product position': 'location',   
    'price': 'price',                 
    'sales volume': 'sales_volume',   
    'promotion': 'is_on_promotion',   
}

# --- Utility Function ---
def derive_status(row):
    """
    Derives the initial 'inventory_status' based on Sales Volume (a proxy for stock level).
    """
    volume = row.get('sales_volume', 0) 
    
    if volume > 1000:
        return "In Stock"
    elif volume > 200:
        return "Low Stock"
    else:
        return "Out of Stock"

# --- Import Logic ---
def import_data():
    """Reads the CSV, transforms data, and loads it into MongoDB."""
    if not MONGO_URI:
        print("Error: MONGO_URI not found. Check your .env file.")
        return

    try:
        # 1. Connect to MongoDB
        client = MongoClient(MONGO_URI)
        db = client[DATABASE_NAME]
        
        # Clear existing data for a clean import
        db['products'].delete_many({})
        db['inventory_movements'].delete_many({})
        print("Existing collections cleared for fresh import.")

        # 2. Load and clean data using Pandas
        # CRITICAL FIX: Add sep=';' to correctly parse the semicolon-delimited file
        df = pd.read_csv(CSV_FILE_PATH, encoding='utf-8', sep=';')
        
        # *** CRITICAL FIX: Clean Column Names ***
        # Strip whitespace from column names and convert to lowercase for uniform mapping
        df.columns = df.columns.str.strip().str.lower()
        
        # 3. Rename columns using the clean, lowercased keys
        df.rename(columns=FIELD_MAPPING, inplace=True)
        
        # 4. Handle 'is_on_promotion' conversion
        promotion_col = 'is_on_promotion'
        if promotion_col in df.columns:
            df[promotion_col] = df[promotion_col].astype(str).str.lower().str.strip().isin(['yes', 'true', 'on', 'y'])
        else:
            print(f"Warning: Column '{promotion_col}' not found after renaming. Setting default 'False'.")
            df[promotion_col] = False

        # Filter down to only the columns we need 
        required_cols = list(FIELD_MAPPING.values())
        
        # Add derived columns
        df['inventory_status'] = df.apply(derive_status, axis=1)
        
        # Final DataFrame for insertion
        final_df = df[required_cols + ['inventory_status']] 
        
        # *** CRITICAL FIX: DROP DUPLICATES ***
        # Ensure that only unique products (based on product_id/SKU) are inserted.
        final_df.drop_duplicates(subset=['product_id'], keep='first', inplace=True)
        
        products_data = final_df.to_dict('records')

        print("DEBUG: Final DataFrame columns after all cleaning:", final_df.columns.tolist())
        print(f"Attempting to import {len(products_data)} unique documents.")


        # 5. Insert data into the 'products' collection
        if products_data:
            db['products'].insert_many(products_data)
            print(f"Successfully imported {len(products_data)} documents into the 'products' collection.")
            
            # 6. Create dummy 'inventory_movements' for demonstration
            movements = []
            
            # CRITICAL FIX: Use timezone.utc for compatibility
            now = datetime.now(timezone.utc) 
            
            # Ensure we only iterate over the *unique* products
            for product in products_data[:10]: 
                movements.append({
                    "product_id": product['product_id'],
                    "timestamp": now,
                    "change_type": "RESTOCK_INIT",
                    "quantity_change": 500
                })
            db['inventory_movements'].insert_many(movements)
            print(f"Successfully created {len(movements)} sample documents in 'inventory_movements'.")

        
        # Ensure the unique index exists on the imported data
        db['products'].create_index("product_id", unique=True)
        print("Unique index on 'product_id' confirmed.")
        
    except FileNotFoundError:
        print(f"Error: CSV file not found at {CSV_FILE_PATH}. Please check the file path.")
    except Exception as e:
        print(f"An error occurred during data import. The error was: {e}")
    finally:
        if 'client' in locals():
            client.close()

if __name__ == "__main__":
    import_data()
