# Inventory Management System

A complete Dockerized inventory management solution with Node.js backend API and Angular frontend.

## Features

### Backend (Node.js API)
- **Core Inventory Management**: Add, edit, remove inventory items
- **Stock Level Tracking**: Real-time stock quantities and adjustments
- **Search & Filter**: Quick search and advanced filtering capabilities
- **Alert System**: Low stock alerts and notifications
- **Data Management**: CSV/Excel import/export functionality
- **User Management**: Role-based access control (Admin/Staff)
- **Basic Reporting**: Inventory summary and movement reports
- **API Documentation**: Complete Swagger/OpenAPI documentation

### Frontend (Angular)
- **Modern UI**: Material Design with responsive layout
- **Dashboard**: Real-time inventory overview with charts and metrics
- **Item Management**: Complete CRUD operations for inventory items
- **Category Management**: Hierarchical category organization
- **Stock Management**: Visual stock adjustments and movement tracking
- **Alert Center**: Real-time notifications and alert management
- **Reports**: Interactive charts and data visualization
- **Data Import/Export**: File upload/download with validation
- **Authentication**: Secure login/register with JWT tokens

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)

### Using Docker (Recommended)

1. Clone the repository
2. Copy environment file:
   ```bash
   cp .env.example .env
   ```
3. Start the application:
   ```bash
   docker-compose up -d
   ```

**Backend API**: `http://localhost:3000`
**Frontend Application**: `http://localhost:4200`
**API Documentation**: `http://localhost:3000/api-docs`
**Database Admin**: `http://localhost:8080`

### Development Mode

For development with hot reloading:

```bash
docker-compose -f docker-compose.dev.yml up -d
```

This will start:
- **Backend API**: `http://localhost:3000` (with hot reload)
- **Frontend**: `http://localhost:4200` (with hot reload)
- **Database Admin**: `http://localhost:8080`

### Local Development (Without Docker)

#### Backend Setup:
1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables:
   ```bash
   cp .env.example .env
   ```

3. Start PostgreSQL database:
   ```bash
   docker-compose up -d postgres
   ```

4. Run database migrations:
   ```bash
   npm run migrate
   ```

5. Seed initial data:
   ```bash
   npm run seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

#### Frontend Setup:
1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm start
   ```

## API Documentation

Once the server is running, visit `http://localhost:3000/api-docs` to view the interactive Swagger documentation.

## Environment Variables

See `.env.example` for required environment variables.

## Database Configuration

### Database Credentials

**Default Database Settings:**
- **Database Type**: PostgreSQL 15
- **Host**: `postgres` (Docker container name)
- **Port**: `5432`
- **Database Name**: `inventory_db`
- **Username**: `inventory_user`
- **Password**: `inventory_password`

### Connection URLs

**Docker Environment (Recommended):**
```
postgresql://inventory_user:inventory_password@postgres:5432/inventory_db
```

**External Client Connection:**
```
postgresql://inventory_user:inventory_password@localhost:5432/inventory_db
```



### Database Access

**Direct Database Connection (when using Docker):**
```bash
# Connect to PostgreSQL container
docker exec -it inventory_postgres psql -U inventory_user -d inventory_db

# Or using external client
psql -h localhost -p 5432 -U inventory_user -d inventory_db
```

**Environment Variables for Database:**
```bash
DB_HOST=postgres           # Docker container name
DB_PORT=5432
DB_NAME=inventory_db
DB_USER=inventory_user
DB_PASSWORD=inventory_password
```

## Database Schema

The system uses PostgreSQL with the following main tables:
- `users` - User accounts and authentication
- `categories` - Product categories
- `items` - Inventory items
- `stock_movements` - Stock transaction history
- `alerts` - System alerts and notifications

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout

### Items Management
- `GET /api/items` - List all items
- `POST /api/items` - Create new item
- `GET /api/items/:id` - Get item details
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Stock Management
- `POST /api/stock/adjust` - Adjust stock levels
- `GET /api/stock/movements` - Get stock movement history
- `GET /api/stock/low-stock` - Get low stock items

### Categories
- `GET /api/categories` - List categories
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

### Reports
- `GET /api/reports/inventory-summary` - Inventory summary report
- `GET /api/reports/stock-movements` - Stock movement report
- `GET /api/reports/low-stock` - Low stock report

### Data Import/Export
- `POST /api/data/import` - Import CSV/Excel data
- `GET /api/data/export` - Export data to CSV/Excel

## Testing

Run tests with:
```bash
npm test
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details
