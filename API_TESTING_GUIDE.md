# API Testing Guide

This guide provides examples for testing the Inventory Management System API endpoints.

## Prerequisites

1. Start the application using `./start.sh` or `docker-compose up -d`
2. The API will be available at `http://localhost:3000`
3. Swagger documentation at `http://localhost:3000/api-docs`

## Authentication

### 1. Login to get JWT token

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "username": "admin",
    "email": "admin@inventory.com",
    "role": "admin",
    "first_name": "System",
    "last_name": "Administrator"
  }
}
```

### 2. Use token in subsequent requests

```bash
export TOKEN="your-jwt-token-here"
```

## Categories Management

### 1. Get all categories

```bash
curl -X GET http://localhost:3000/api/categories \
  -H "Authorization: Bearer $TOKEN"
```

### 2. Create a new category

```bash
curl -X POST http://localhost:3000/api/categories \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Electronics",
    "description": "Electronic devices and components"
  }'
```

## Items Management

### 1. Get all items with pagination

```bash
curl -X GET "http://localhost:3000/api/items?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

### 2. Search items

```bash
curl -X GET "http://localhost:3000/api/items?search=mouse&stock_status=in_stock" \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Create a new item

```bash
curl -X POST http://localhost:3000/api/items \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "ELEC-001",
    "name": "Wireless Mouse",
    "description": "Ergonomic wireless mouse",
    "category_id": "category-uuid-here",
    "current_stock": 25,
    "minimum_stock": 5,
    "maximum_stock": 100,
    "cost_price": 15.99,
    "selling_price": 29.99,
    "supplier": "TechCorp Inc",
    "barcode": "1234567890123",
    "location": "A1-B2"
  }'
```

### 4. Update an item

```bash
curl -X PUT http://localhost:3000/api/items/item-uuid-here \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "current_stock": 30,
    "cost_price": 14.99
  }'
```

## Stock Management

### 1. Adjust stock levels

```bash
curl -X POST http://localhost:3000/api/stock/adjust \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": "item-uuid-here",
    "quantity": 10,
    "movement_type": "in",
    "reason": "New shipment received",
    "reference_number": "SHIP-001"
  }'
```

### 2. Get stock movement history

```bash
curl -X GET "http://localhost:3000/api/stock/movements?page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Get low stock items

```bash
curl -X GET "http://localhost:3000/api/stock/low-stock?threshold=10" \
  -H "Authorization: Bearer $TOKEN"
```

## Alerts Management

### 1. Get all alerts

```bash
curl -X GET "http://localhost:3000/api/alerts?is_read=false" \
  -H "Authorization: Bearer $TOKEN"
```

### 2. Mark alert as read

```bash
curl -X PATCH http://localhost:3000/api/alerts/alert-uuid-here/read \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Get alert statistics

```bash
curl -X GET http://localhost:3000/api/alerts/stats \
  -H "Authorization: Bearer $TOKEN"
```

## Reports

### 1. Get inventory summary

```bash
curl -X GET http://localhost:3000/api/reports/inventory-summary \
  -H "Authorization: Bearer $TOKEN"
```

### 2. Get stock movement report

```bash
curl -X GET "http://localhost:3000/api/reports/stock-movements?date_from=2024-01-01&date_to=2024-12-31" \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Get low stock report

```bash
curl -X GET "http://localhost:3000/api/reports/low-stock?threshold=5" \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Get top items by value

```bash
curl -X GET "http://localhost:3000/api/reports/top-items?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

## Data Import/Export

### 1. Download CSV template

```bash
curl -X GET "http://localhost:3000/api/data/template?type=items" \
  -H "Authorization: Bearer $TOKEN" \
  -o items_template.csv
```

### 2. Export data to CSV

```bash
curl -X GET "http://localhost:3000/api/data/export?type=items" \
  -H "Authorization: Bearer $TOKEN" \
  -o inventory_export.csv
```

### 3. Import data from CSV

```bash
curl -X POST http://localhost:3000/api/data/import \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@items.csv" \
  -F "type=items"
```

## User Management (Admin only)

### 1. Get all users

```bash
curl -X GET "http://localhost:3000/api/users?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

### 2. Create a new user

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "email": "user@example.com",
    "password": "password123",
    "first_name": "John",
    "last_name": "Doe",
    "role": "staff"
  }'
```

### 3. Get user statistics

```bash
curl -X GET http://localhost:3000/api/users/stats \
  -H "Authorization: Bearer $TOKEN"
```

## Error Handling Examples

### 1. Invalid credentials

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "wrongpassword"
  }'
```

**Response:**
```json
{
  "error": "Invalid credentials",
  "timestamp": "2024-09-08T16:45:00.000Z"
}
```

### 2. Missing authentication

```bash
curl -X GET http://localhost:3000/api/items
```

**Response:**
```json
{
  "error": "Access token required",
  "timestamp": "2024-09-08T16:45:00.000Z"
}
```

### 3. Validation error

```bash
curl -X POST http://localhost:3000/api/items \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "",
    "name": ""
  }'
```

**Response:**
```json
{
  "error": "Validation error",
  "details": "sku is not allowed to be empty, name is not allowed to be empty",
  "timestamp": "2024-09-08T16:45:00.000Z"
}
```

## Testing with Postman

1. Import the collection from the Swagger documentation
2. Set up environment variables:
   - `base_url`: `http://localhost:3000`
   - `token`: Your JWT token from login
3. Use the pre-request script to automatically set the Authorization header

## Testing with curl scripts

Save the following as `test-api.sh`:

```bash
#!/bin/bash

BASE_URL="http://localhost:3000"

# Login and get token
TOKEN=$(curl -s -X POST $BASE_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}' | \
  jq -r '.token')

echo "Token: $TOKEN"

# Test endpoints
curl -H "Authorization: Bearer $TOKEN" $BASE_URL/api/items
curl -H "Authorization: Bearer $TOKEN" $BASE_URL/api/categories
curl -H "Authorization: Bearer $TOKEN" $BASE_URL/api/reports/inventory-summary
```

Make it executable and run:
```bash
chmod +x test-api.sh
./test-api.sh
```
