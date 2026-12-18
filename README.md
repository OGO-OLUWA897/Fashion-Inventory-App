# Fashion Inventory App

A product catalogue and stock-tracking system for fashion retail, with an Angular frontend and an authenticated Flask REST API backed by MongoDB.

## Features

- Product catalogue with full CRUD operations
- Stock movement tracking
- User registration and login with bcrypt-hashed passwords
- JWT-protected API endpoints (1-hour access tokens)
- Data import tooling and a sample product dataset (`zara.csv`)
- API tester script for exercising endpoints during development

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Angular (Angular CLI), TypeScript |
| Backend | Python, Flask, Flask-CORS |
| Database | MongoDB (PyMongo) |
| Auth | Flask-JWT-Extended, Flask-Bcrypt |
| Data | pandas |

## Project Structure

```text
Fashion-Inventory-App/
├── Frontend/
│   └── inventory-app/        # Angular application
└── fashion_inventory_api/
    ├── app.py                # Flask API (auth, products, stock movements)
    ├── utils.py              # Database helpers and validation
    ├── data_importer.py      # Dataset import
    ├── api_tester.py         # Endpoint test script
    ├── zara.csv              # Sample product data
    └── requirements.txt
```

## Getting Started

### Backend

```bash
git clone https://github.com/OGO-OLUWA897/Fashion-Inventory-App.git
cd Fashion-Inventory-App/fashion_inventory_api
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Set your environment variables (MongoDB connection and a strong `JWT_SECRET_KEY`) in a `.env` file, then run:

```bash
python app.py
```

### Frontend

```bash
cd ../Frontend/inventory-app
npm install
ng serve
```

Open http://localhost:4200/ in your browser.

## API Overview

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/` | Health check and database status | No |
| POST | `/api/auth/register` | Register a user | No |
| POST | `/api/auth/login` | Log in and receive a JWT | No |
| GET | `/api/products` | List products | No |

Additional product and stock-movement endpoints are implemented in `fashion_inventory_api/app.py`.

## Author

**Kolipe Ogo-Oluwa Emmanuel** — [GitHub](https://github.com/OGO-OLUWA897)
