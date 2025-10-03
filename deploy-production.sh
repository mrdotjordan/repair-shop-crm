#!/bin/bash

# CRM Production Deployment Script
echo "🚀 Starting CRM Production Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install Docker first."
    print_status "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed. Please install Docker Compose first."
    print_status "Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

# Create necessary directories
print_status "Creating directories..."
mkdir -p data logs

# Set proper permissions
print_status "Setting permissions..."
chmod 755 data logs

# Build and start the application
print_status "Building Docker image..."
docker-compose build

if [ $? -eq 0 ]; then
    print_success "Docker image built successfully!"
else
    print_error "Failed to build Docker image!"
    exit 1
fi

# Start the application
print_status "Starting CRM application..."
docker-compose up -d

if [ $? -eq 0 ]; then
    print_success "CRM application started successfully!"
else
    print_error "Failed to start CRM application!"
    exit 1
fi

# Wait for application to be ready
print_status "Waiting for application to be ready..."
sleep 10

# Check if application is running
if curl -f http://localhost:4000/api/settings > /dev/null 2>&1; then
    print_success "CRM is running and accessible at http://localhost:4000"
else
    print_warning "Application may still be starting up. Check logs with: docker-compose logs -f"
fi

# Show useful commands
echo ""
print_status "Useful commands:"
echo "  View logs:     docker-compose logs -f"
echo "  Stop app:      docker-compose down"
echo "  Restart app:   docker-compose restart"
echo "  Update app:    docker-compose pull && docker-compose up -d"
echo "  View status:   docker-compose ps"
echo ""
print_success "Deployment complete! 🎉"
