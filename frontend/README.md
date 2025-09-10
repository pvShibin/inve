# Inventory Management System - Angular Frontend

This is the Angular frontend for the Inventory Management System, providing a modern, responsive user interface for managing inventory, stock levels, and reporting.

## Features

- **Modern UI**: Built with Angular Material Design components
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Real-time Dashboard**: Live inventory overview with charts and metrics
- **Complete CRUD Operations**: Full item and category management
- **Stock Management**: Visual stock adjustments and movement tracking
- **Alert System**: Real-time notifications and alert management
- **Reports & Analytics**: Interactive charts and data visualization
- **Data Import/Export**: File upload/download with validation
- **Authentication**: Secure JWT-based authentication system

## Technology Stack

- **Angular 17**: Latest version with standalone components
- **Angular Material**: Material Design components
- **RxJS**: Reactive programming for API calls
- **Chart.js**: Data visualization and charts
- **TypeScript**: Type-safe development
- **SCSS**: Enhanced CSS with variables and mixins

## Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── components/          # Feature components
│   │   │   ├── auth/           # Authentication components
│   │   │   ├── dashboard/      # Dashboard and overview
│   │   │   ├── items/          # Item management
│   │   │   ├── categories/     # Category management
│   │   │   ├── stock/          # Stock management
│   │   │   ├── alerts/         # Alert management
│   │   │   ├── reports/        # Reports and analytics
│   │   │   └── data/           # Data import/export
│   │   ├── services/           # API services
│   │   ├── models/             # TypeScript interfaces
│   │   ├── guards/             # Route guards
│   │   └── interceptors/       # HTTP interceptors
│   ├── environments/           # Environment configurations
│   └── assets/                # Static assets
├── Dockerfile                 # Production Docker configuration
├── Dockerfile.dev            # Development Docker configuration
└── nginx.conf               # Nginx configuration
```

## Development

### Prerequisites

- Node.js 20+ (for local development)
- npm or yarn
- Docker (for containerized development)

### Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm start
   ```

3. **Build for production:**
   ```bash
   npm run build:prod
   ```

### Docker Development

1. **Using development Docker Compose:**
   ```bash
   docker-compose -f docker-compose.dev.yml up -d frontend
   ```

2. **Access the application:**
   - Frontend: http://localhost:4200
   - Backend API: http://localhost:3000

## API Integration

The frontend communicates with the backend API through dedicated services:

- **AuthService**: Authentication and user management
- **ItemService**: Item CRUD operations
- **CategoryService**: Category management
- **StockService**: Stock movements and adjustments
- **AlertService**: Alert management
- **ReportService**: Reports and analytics
- **DataService**: Import/export functionality

## Authentication

The application uses JWT-based authentication:

1. **Login**: Users authenticate with username/password
2. **Token Storage**: JWT tokens are stored in localStorage
3. **Route Protection**: AuthGuard protects authenticated routes
4. **API Interceptor**: Automatically adds Bearer token to API requests

## Components Overview

### Core Components

- **LoginComponent**: User authentication
- **RegisterComponent**: User registration
- **DashboardComponent**: Main dashboard with overview
- **NavigationComponent**: Side navigation menu

### Feature Components

- **ItemsListComponent**: Item listing with filters and pagination
- **ItemFormComponent**: Create/edit item dialog
- **ItemDetailsComponent**: Detailed item view
- **CategoriesListComponent**: Category management
- **StockMovementsComponent**: Stock movement history
- **AlertsListComponent**: Alert management
- **ReportsComponent**: Reports and analytics
- **DataImportExportComponent**: Data management

## Styling

The application uses:

- **Angular Material**: Pre-built Material Design components
- **Custom SCSS**: Additional styling and theming
- **Responsive Design**: Mobile-first approach
- **CSS Grid/Flexbox**: Modern layout techniques

## Environment Configuration

### Development Environment
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
  appName: 'Inventory Management System',
  version: '1.0.0'
};
```

### Production Environment
```typescript
export const environment = {
  production: true,
  apiUrl: '/api',
  appName: 'Inventory Management System',
  version: '1.0.0'
};
```

## Building and Deployment

### Production Build

```bash
npm run build:prod
```

### Docker Production Build

```bash
docker build -t inventory-frontend .
```

### Docker Run

```bash
docker run -p 4200:80 inventory-frontend
```

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run e2e
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details
