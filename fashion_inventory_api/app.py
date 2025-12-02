from bson.objectid import ObjectId
from utils import get_db, mongo_to_json, PRODUCT_COLLECTION, MOVEMENTS_COLLECTION, validate_product_data, get_current_timestamp, REQUIRED_PRODUCT_FIELDS, USERS_COLLECTION # Import USERS_COLLECTION
from flask import jsonify, request, Flask
from flask_cors import CORS
from flask_jwt_extended import create_access_token, JWTManager, jwt_required, get_jwt_identity 
from flask_bcrypt import Bcrypt
import datetime
import os

app = Flask(__name__)
CORS(app)
app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "your-default-insecure-key") 
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = datetime.timedelta(hours=1)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)

db = get_db()
if db is not None:
    products_collection = db[PRODUCT_COLLECTION]
    movements_collection = db[MOVEMENTS_COLLECTION]
    users_collection = db.get_collection(USERS_COLLECTION)
else:
    products_collection = None
    movements_collection = None
    users_collection = None

@app.errorhandler(404)
def resource_not_found(e):
    """Custom 404 error response."""
    return jsonify(error="The requested resource was not found."), 404

@app.route('/', methods=['GET'])
def home():
    """API health check and welcome message."""
    status = "Connected" if db is not None else "Disconnected"
    return jsonify({
        "status": "API Running",
        "service": "Product Catalog & Stock Tracker API",
        "database_connection": status,
        "api_version": "1.0"
    })

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json(silent=True)
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"msg": "Missing username or password"}), 400

    if users_collection.find_one({"username": username}):
        return jsonify({"msg": "User already exists"}), 409

    hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
    
    users_collection.insert_one({
        "username": username,
        "password": hashed_password
    })

    return jsonify({"msg": "User created successfully"}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True)
    username = data.get('username')
    password = data.get('password')

    user = users_collection.find_one({"username": username})

    if user and bcrypt.check_password_hash(user['password'], password):
        access_token = create_access_token(identity=username) 
        return jsonify(access_token=access_token, username=username), 200
    else:
        return jsonify({"msg": "Bad username or password"}), 401


# 1. CORE CRUD: RETRIEVE (GET) - PUBLIC ACCESS

@app.route('/api/products', methods=['GET'])
def get_all_products():
    """
    Retrieves all product documents from the 'products' collection.
    Endpoint: GET /api/products
    """
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503

    try:
        cursor = products_collection.find() 
        products_list = list(cursor)

        return jsonify(mongo_to_json(products_list)), 200
    except Exception as e:
        print(f"Error fetching all products: {e}")
        return jsonify(error="An internal error occurred while fetching products."), 500

@app.route('/api/products/<string:product_id>', methods=['GET'])
def get_product_by_id(product_id):
    """
    Retrieves a single product document by its unique product_id (SKU).
    Endpoint: GET /api/products/<product_id>
    """
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503

    try:
        product = products_collection.find_one({"product_id": product_id})

        if product:
            return jsonify(mongo_to_json(product)), 200
        else:
            return jsonify(error=f"Product with ID '{product_id}' not found."), 404
    except Exception as e:
        print(f"Error fetching product {product_id}: {e}")
        return jsonify(error="An internal error occurred."), 500
    
    
# 2. CORE CRUD: CREATE (POST) - NOW PROTECTED

@app.route('/api/products', methods=['POST'])
@jwt_required()
def create_product():
    """
    Creates a new product document.
    Endpoint: POST /api/products
    """
    current_user = get_jwt_identity() 
    print(f"User {current_user} is creating a new product.")
    
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503
    
    data = request.get_json(silent=True)
    if not data:
        return jsonify(error="Invalid JSON input."), 400

    errors = validate_product_data(data, is_patch=False)
    if errors:
        return jsonify(errors), 400

    try:
        existing_product = products_collection.find_one({"product_id": data['product_id']})
        if existing_product:
            return jsonify(error=f"Product ID '{data['product_id']}' already exists."), 409 # Conflict

        if 'inventory_status' not in data:
            data['inventory_status'] = "Newly Added - Status Pending"
            
       
        data['created_by'] = current_user 

        result = products_collection.insert_one(data)
        
        created_product = products_collection.find_one({"_id": result.inserted_id})
        return jsonify(mongo_to_json(created_product)), 201
    
    except Exception as e:
        print(f"Error creating product: {e}")
        return jsonify(error="An internal error occurred during creation."), 500


# 3. CORE CRUD: UPDATE (PATCH) - NOW PROTECTED

@app.route('/api/products/<string:product_id>', methods=['PATCH'])
@jwt_required() 
def update_product(product_id):
    """
    Updates specific fields of an existing product document.
    Endpoint: PATCH /api/products/<product_id>
    """
    current_user = get_jwt_identity() 
    print(f"User {current_user} is updating product {product_id}.")

    if products_collection is None:
        return jsonify(error="Database connection failed."), 503

    update_data = request.get_json(silent=True)
    if not update_data:
        return jsonify(error="Invalid JSON input."), 400

    errors = validate_product_data(update_data, is_patch=True)
    if errors:
        return jsonify(errors), 400

    try:
        result = products_collection.update_one(
            {"product_id": product_id},
            {"$set": update_data}
        )

        if result.matched_count == 0:
            return jsonify(error=f"Product with ID '{product_id}' not found."), 404
        
        updated_product = products_collection.find_one({"product_id": product_id})
        return jsonify(mongo_to_json(updated_product)), 200

    except Exception as e:
        print(f"Error updating product {product_id}: {e}")
        return jsonify(error="An internal error occurred during update."), 500


# 4. CORE CRUD: DELETE (DELETE) - NOW PROTECTED

@app.route('/api/products/<string:product_id>', methods=['DELETE'])
@jwt_required()
def delete_product(product_id):
    """
    Deletes an existing product document and its related inventory movements.
    Endpoint: DELETE /api/products/<product_id>
    """
    current_user = get_jwt_identity() 
    print(f"User {current_user} is deleting product {product_id}.")
    
    if products_collection is None or db is None:
        return jsonify(error="Database connection failed."), 503

    try:
        result = products_collection.delete_one({"product_id": product_id})

        if result.deleted_count == 0:
            return jsonify(error=f"Product with ID '{product_id}' not found."), 404
        
        db[MOVEMENTS_COLLECTION].delete_many({"product_id": product_id})

        return '', 204

    except Exception as e:
        print(f"Error deleting product {product_id}: {e}")
        return jsonify(error="An internal error occurred during deletion."), 500
    

@app.route('/api/movements', methods=['POST'])
@jwt_required() 
def create_movement():
    """
    Records a new stock movement (RESTOCK, SALE, OUTWARD, etc.).
    Endpoint: POST /api/movements
    """
    current_user = get_jwt_identity() 
    print(f"User {current_user} is logging a movement.")
    
    if db is None:
        return jsonify(error="Database connection failed."), 503
    
    data = request.get_json(silent=True)
    if not data or 'product_id' not in data or 'change_type' not in data or 'quantity_change' not in data:
        return jsonify(error="Missing required fields: product_id, change_type, quantity_change."), 400

    product = products_collection.find_one({"product_id": data['product_id']})
    if not product:
        return jsonify(error=f"Product with ID '{data['product_id']}' does not exist."), 404

    data['timestamp'] = get_current_timestamp()
    
    try:
        result = db[MOVEMENTS_COLLECTION].insert_one(data)
        
        created_movement = db[MOVEMENTS_COLLECTION].find_one({"_id": result.inserted_id})
        return jsonify(mongo_to_json(created_movement)), 201
    except Exception as e:
        print(f"Error creating movement: {e}")
        return jsonify(error="An internal error occurred during movement creation."), 500

@app.route('/api/products/<string:product_id>/history', methods=['GET'])
def get_movement_history(product_id):
    """
    Retrieves all inventory movements associated with a specific product ID.
    Endpoint: GET /api/products/<product_id>/history
    """
    if db is None:
        return jsonify(error="Database connection failed."), 503
    
    try:
        cursor = db[MOVEMENTS_COLLECTION].find({"product_id": product_id}).sort("timestamp", -1)
        movements = [mongo_to_json(doc) for doc in cursor]
        
        if not movements:
            if products_collection.find_one({"product_id": product_id}) is None:
                return jsonify(error=f"Product with ID '{product_id}' not found."), 404
            
        return jsonify(movements), 200
    except Exception as e:
        print(f"Error fetching movement history for {product_id}: {e}")
        return jsonify(error="An internal error occurred while fetching history."), 500


# 6. ADVANCED FUNCTIONALITY: FILTERING AND REPORTING (PUBLIC ACCESS)

@app.route('/api/products/filter', methods=['GET'])
def filter_products():
    """
    Dynamically filters products based on query parameters (e.g., location, category, search).
    Endpoint: GET /api/products/filter?category=shoes&search=hoodie
    """
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503
    
    query_params = request.args.to_dict()
    final_query = {}
    
    for key, value in query_params.items():
        if key in ['category', 'location', 'inventory_status']:
            final_query[key] = value

        if key == 'promotion':
            final_query['is_on_promotion'] = value.lower() in ['true', 'yes', 't', 'y']
            
    search_term = query_params.get('search') 
    if search_term:
        search_regex = {"$regex": search_term, "$options": "i"}
        
        search_condition = {
            "$or": [
                {"name": search_regex},
                {"product_id": search_regex}
            ]
        }
        
        if final_query:
            final_query = {"$and": [final_query, search_condition]}
        else:
            final_query = search_condition

    try:
        cursor = products_collection.find(final_query) 
        products = [mongo_to_json(doc) for doc in cursor]
        return jsonify(products), 200
    except Exception as e:
        print(f"Error filtering products: {e}")
        return jsonify(error="An internal error occurred during filtering."), 500

@app.route('/api/products/bestsellers', methods=['GET'])
def get_bestsellers():
    """
    Retrieves the top 10 products based on sales_volume.
    Endpoint: GET /api/products/bestsellers
    """
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503
    
    try:
        cursor = products_collection.find({}).sort("sales_volume", -1).limit(10)
        products = [mongo_to_json(doc) for doc in cursor]
        return jsonify(products), 200
    except Exception as e:
        print(f"Error fetching bestsellers: {e}")
        return jsonify(error="An internal error occurred while fetching bestsellers."), 500

@app.route('/api/products/summary/category', methods=['GET'])
def aggregate_category_summary():
    """
    Uses MongoDB Aggregation Framework to count the number of products in each category.
    Endpoint: GET /api/products/summary/category
    """
    if products_collection is None:
        return jsonify(error="Database connection failed."), 503

    try:
        pipeline = [
            {
                '$group': {
                    '_id': '$category', 
                    'count': {'$sum': 1} 
                }
            },
            {
                '$sort': {
                    'count': -1
                }
            }
        ]
        
        results = list(products_collection.aggregate(pipeline))
        
        summary = [{"category": doc['_id'], "count": doc['count']} for doc in results]
        
        return jsonify(summary), 200
    except Exception as e:
        print(f"Error running aggregation: {e}")
        return jsonify(error="An internal error occurred during aggregation."), 500

if __name__ == '__main__':
    if products_collection is not None:  
        try:
            products_collection.create_index("product_id", unique=True)
            print("INFO: Unique index on product_id ensured.")
        except Exception as e:
            print(f"Warning: Could not create index. It may already exist. Error: {e}")

    app.run(debug=True, threaded=False, use_reloader=False)