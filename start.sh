#!/bin/bash

# Inventory Management System Startup Script

echo "🚀 Starting Inventory Management System..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create uploads directory if it doesn't exist
mkdir -p uploads

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    if [ -f env.example ]; then
        cp env.example .env
        echo "📝 Created .env file from env.example"
    else
        echo "⚠️  No env.example file found. Please create a .env file manually."
    fi
fi

# Start the services
echo "🐳 Starting Docker containers..."
docker-compose up -d

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Check if the application is running
echo "🔍 Checking application status..."
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ Application is running successfully!"
    echo ""
    echo "📚 API Documentation: http://localhost:3000/api-docs"
    echo "🏥 Health Check: http://localhost:3000/health"
    echo "🌐 API Base URL: http://localhost:3000/api"
    echo ""
    echo "🔑 Default Admin Credentials:"
    echo "   Username: admin"
    echo "   Password: admin123"
    echo ""
    echo "📊 To view logs: docker-compose logs -f app"
    echo "🛑 To stop: docker-compose down"
else
    echo "❌ Application failed to start. Check logs with: docker-compose logs app"
    exit 1
fi
