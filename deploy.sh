#!/bin/bash

# CRM Deployment Script
echo "🚀 Starting CRM deployment..."

# Build the frontend
echo "📦 Building frontend..."
npm run build

# Copy built files to server directory
echo "📋 Copying built files..."
cp -r dist/* server/public/ 2>/dev/null || mkdir -p server/public && cp -r dist/* server/public/

# Install production dependencies
echo "📥 Installing production dependencies..."
npm ci --only=production

echo "✅ Deployment preparation complete!"
echo "📁 Built files are in server/public/"
echo "🌐 Start server with: node server/index.js"

