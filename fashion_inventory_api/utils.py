import os
from dotenv import load_dotenv
from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime, timezone
import time
import numpy as np 

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = "fashion_inventory"
PRODUCT_COLLECTION = 'products'
MOVEMENTS_COLLECTION = 'inventory_movements'
USERS_COLLECTION = 'users'

db = None
products_collection = None
users_collection = None 

def get_db():
    """Establishes the MongoDB connection."""
    global db, products_collection, users_collection
    if db is None:
        try:
            client = MongoClient(MONGO_URI)
            client.admin.command('ping')
            db = client[DATABASE_NAME]
            products_collection = db[PRODUCT_COLLECTION]
            users_collection = db[USERS_COLLECTION] 
            print("MongoDB connected successfully.")
        except Exception as e:
            print(f"Failed to connect to MongoDB: {e}")
            db = None 
    return db

def mongo_to_json(data):
    """
    Converts a MongoDB document (including ObjectId, datetime, and NaN) 
    to a JSON serializable dict.
    """
    if data is None:
        return None
    

    if isinstance(data, (np.float64, float)) and np.isnan(data):
        return None
    
    if isinstance(data, list):
        return [mongo_to_json(item) for item in data]
    
    if not isinstance(data, dict):
        return data

    data_copy = data.copy()
    
    if '_id' in data_copy:
        data_copy['_id'] = str(data_copy['_id'])
    
    for key, value in data_copy.items():
        if isinstance(value, datetime):
            data_copy[key] = value.isoformat()
        
        elif isinstance(value, (dict, list)):
             data_copy[key] = mongo_to_json(value)
        elif isinstance(value, (np.float64, float)) and np.isnan(value):
            data_copy[key] = None 

    return data_copy

def get_current_timestamp():
    """Returns a timezone-aware UTC datetime object."""
    return datetime.now(timezone.utc)


REQUIRED_PRODUCT_FIELDS = ['product_id', 'name', 'category', 'location', 'price', 'sales_volume']

def validate_product_data(data, is_patch=False):
    """
    Performs basic validation on incoming JSON data for product creation/update.
    """
    errors = {}
    data_keys = set(data.keys())

    if not is_patch:
        for field in REQUIRED_PRODUCT_FIELDS:
            if field not in data_keys:
                errors[field] = f"Missing required field: {field}"
    
    if 'price' in data_keys and not isinstance(data.get('price'), (int, float)):
        errors['price'] = "Price must be a number."
    
    if 'sales_volume' in data_keys and not isinstance(data.get('sales_volume'), int):
        errors['sales_volume'] = "Sales Volume must be an integer."

    if '_id' in data_keys:
        errors['_id'] = "Cannot manually set or update _id."

    return errors