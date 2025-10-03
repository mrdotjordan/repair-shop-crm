# CRM Deployment Guide

This guide covers multiple ways to deploy your CRM application to a server.

## Prerequisites

- Node.js 18+ installed on your server
- npm or yarn package manager
- Basic knowledge of your target deployment platform

## Option 1: Simple Server Deployment

### 1. Build the Application

```bash
# Install dependencies
npm install

# Build the frontend
npm run build

# Copy built files to server directory
mkdir -p server/public
cp -r dist/* server/public/
```

### 2. Deploy to Your Server

```bash
# Copy the entire project to your server
scp -r . user@your-server:/path/to/your/app

# SSH into your server
ssh user@your-server

# Navigate to your app directory
cd /path/to/your/app

# Install production dependencies
npm ci --only=production

# Start the application
node server/index.js
```

### 3. Run as a Service (Linux)

Create a systemd service file:

```bash
sudo nano /etc/systemd/system/crm.service
```

Add this content:

```ini
[Unit]
Description=CRM Application
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/your/app
ExecStart=/usr/bin/node server/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start the service:

```bash
sudo systemctl enable crm
sudo systemctl start crm
sudo systemctl status crm
```

## Option 2: Docker Deployment

### 1. Build and Run with Docker

```bash
# Build the Docker image
docker build -t crm-app .

# Run the container
docker run -d -p 4000:4000 --name crm crm-app
```

### 2. Using Docker Compose

```bash
# Start the application
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down
```

## Option 3: Cloud Platform Deployment

### Heroku

1. Install Heroku CLI
2. Create a `Procfile`:

```
web: node server/index.js
```

3. Deploy:

```bash
heroku create your-app-name
git push heroku main
```

### DigitalOcean App Platform

1. Connect your GitHub repository
2. Set build command: `npm run build`
3. Set run command: `node server/index.js`
4. Set environment variables as needed

### AWS EC2

1. Launch an EC2 instance
2. Install Node.js and npm
3. Clone your repository
4. Follow the Simple Server Deployment steps
5. Configure security groups to allow port 4000

### Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel`
3. Configure as a Node.js application

## Environment Variables

Set these environment variables for production:

```bash
NODE_ENV=production
PORT=4000
```

## Database Backup

Your SQLite database is stored in the `data/` directory. To backup:

```bash
# Copy the database files
cp -r data/ backup-$(date +%Y%m%d)/
```

## SSL/HTTPS Setup

For production, you should use HTTPS. You can:

1. Use a reverse proxy like Nginx
2. Use Let's Encrypt for free SSL certificates
3. Use your hosting provider's SSL options

### Nginx Configuration Example

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Monitoring and Logs

### PM2 Process Manager

Install PM2 for better process management:

```bash
npm install -g pm2

# Start the application
pm2 start server/index.js --name crm

# Monitor
pm2 monit

# View logs
pm2 logs crm
```

### Log Files

The application logs to the console. To save logs:

```bash
# Redirect output to log file
node server/index.js > app.log 2>&1

# Or use PM2 for automatic log management
pm2 start server/index.js --name crm --log-date-format="YYYY-MM-DD HH:mm:ss"
```

## Troubleshooting

### Common Issues

1. **Port already in use**: Change the PORT environment variable
2. **Database permissions**: Ensure the `data/` directory is writable
3. **Build errors**: Check Node.js version compatibility
4. **Static files not serving**: Verify the `public/` directory exists and contains built files

### Health Check

Test your deployment:

```bash
# Check if the server is running
curl http://your-server:4000/api/settings

# Check the frontend
curl http://your-server:4000
```

## Security Considerations

1. **Change default passwords** for production
2. **Use environment variables** for sensitive data
3. **Enable HTTPS** in production
4. **Regular backups** of the database
5. **Keep dependencies updated**
6. **Use a firewall** to restrict access

## Performance Optimization

1. **Enable gzip compression** in your reverse proxy
2. **Use a CDN** for static assets
3. **Implement caching** for API responses
4. **Monitor resource usage** with tools like PM2 or system monitoring

## Support

If you encounter issues during deployment:

1. Check the application logs
2. Verify all dependencies are installed
3. Ensure the database directory is writable
4. Check network connectivity and firewall settings
5. Review the troubleshooting section above

