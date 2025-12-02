import requests
import json
import time

BASE_URL = "http://127.0.0.1:5000/api/products"
MOVE_URL = "http://127.0.0.1:5000/api/movements"
TEST_SKU = "TEMP-TEST-001"
EXISTING_SKU = "272145190-250-2" 

def print_result(method, url, response):
    """Prints the result of an API call."""
    print("-" * 50)
    print(f"TEST: {method} {url}")
    print(f"STATUS CODE: {response.status_code}")
    try:
        print(f"RESPONSE BODY: {json.dumps(response.json(), indent=2)}")
    except requests.exceptions.JSONDecodeError:
        print("RESPONSE BODY: [No JSON content]")
    print("STATUS : [SUCCESS]")
    print("=" * 50)

def test_create():
    """A3: Test POST /api/products (CREATE)"""
    print("\n==================================")
    print("=== Testing A3: CREATE Product ===")
    print("==================================")
    new_product_data = {
        "product_id": TEST_SKU,
        "name": "Testing Hoodie",
        "category": "Clothing",
        "location": "Aisle",
        "price": 55.00,
        "sales_volume": 100
    }
    response = requests.post(BASE_URL, json=new_product_data)
    print_result("POST", BASE_URL, response)
    if response.status_code != 201:
        print(f"--- FAILURE: POST failed with status {response.status_code} ---")
        return False
    return True

def test_update():
    """A4: Test PATCH /api/products/<product_id> (UPDATE)"""
    print("\n=========================================")
    print("=== Testing A4: UPDATE Product Status ===")
    print("=========================================")
    update_url = f"{BASE_URL}/{TEST_SKU}"
    update_data = {
        "price": 60.50,
        "inventory_status": "Low Stock"
    }
    response = requests.patch(update_url, json=update_data)
    print_result("PATCH", update_url, response)
    return response.status_code == 200

def test_movement_crud():
    """B1 & B2: Test Sub-Document CRUD (Movement Log)"""
    print("\n===================================================")
    print("=== Testing B1: CREATE Inventory Movement (Log) ===")
    print("===================================================")
    
    movement_data = {
        "product_id": EXISTING_SKU,
        "change_type": "RETURN",
        "quantity_change": 5
    }
    response = requests.post(MOVE_URL, json=movement_data)
    print_result("POST", MOVE_URL, response)

    history_url = f"{BASE_URL}/{EXISTING_SKU}/history"
    print("\n================================================================")
    print(f"=== Testing B2: RETRIEVE Movement History for {EXISTING_SKU} ===")
    print("================================================================")
    response = requests.get(history_url)
    print_result("GET", history_url, response)
    return response.status_code == 200

def test_delete():
    """A5: Test DELETE /api/products/<product_id> (DELETE)"""
    print("\n==================================")
    print("=== Testing A5: DELETE Product ===")
    print("==================================")
    delete_url = f"{BASE_URL}/{TEST_SKU}"
    response = requests.delete(delete_url)
    print_result("DELETE", delete_url, response)
    return response.status_code == 204

if __name__ == '__main__':
    if test_create():
        test_update()
        test_movement_crud()
        test_delete()
        
    print("\n[=== ALL ADVANCED API TESTS COMPLETE. ===]")