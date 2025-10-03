# Cloud Deployment Configurations

## Railway Deployment

### 1. Connect to Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project
railway init
```

### 2. Railway Configuration
Create `railway.json`:
```json
{
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "node server/index.js",
    "healthcheckPath": "/api/settings",
    "healthcheckTimeout": 100,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### 3. Environment Variables
Set in Railway dashboard:
- `NODE_ENV=production`
- `PORT=4000`

---

## DigitalOcean App Platform

### 1. App Spec
Create `.do/app.yaml`:
```yaml
name: repair-shop-crm
services:
- name: web
  source_dir: /
  github:
    repo: your-username/your-repo
    branch: main
  run_command: node server/index.js
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  http_port: 4000
  health_check:
    http_path: /api/settings
  envs:
  - key: NODE_ENV
    value: production
  - key: PORT
    value: "4000"
```

### 2. Build Command
Set in DigitalOcean dashboard:
- Build Command: `npm run build`
- Run Command: `node server/index.js`

---

## Render Deployment

### 1. Render Configuration
Create `render.yaml`:
```yaml
services:
- type: web
  name: repair-shop-crm
  env: node
  plan: starter
  buildCommand: npm run build
  startCommand: node server/index.js
  healthCheckPath: /api/settings
  envVars:
  - key: NODE_ENV
    value: production
  - key: PORT
    value: 4000
```

### 2. Environment Variables
Set in Render dashboard:
- `NODE_ENV=production`
- `PORT=4000`

---

## Heroku Deployment

### 1. Create Procfile
Create `Procfile`:
```
web: node server/index.js
```

### 2. Heroku Configuration
```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create app
heroku create your-repair-shop-crm

# Set environment variables
heroku config:set NODE_ENV=production

# Deploy
git push heroku main
```

---

## Vercel Deployment

### 1. Vercel Configuration
Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server/index.js"
    },
    {
      "src": "/(.*)",
      "dest": "server/index.js"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  }
}
```

### 2. Deploy
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

---

## AWS EC2 Deployment

### 1. Launch EC2 Instance
- Choose Ubuntu 20.04 LTS
- Instance type: t3.micro (free tier)
- Security group: Allow HTTP (80), HTTPS (443), SSH (22)

### 2. Setup Server
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Docker
sudo apt-get install -y docker.io docker-compose
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER

# Clone repository
git clone https://github.com/your-username/your-repo.git
cd your-repo

# Deploy with Docker
chmod +x deploy-production.sh
./deploy-production.sh
```

### 3. Setup Nginx Reverse Proxy
```bash
# Install Nginx
sudo apt install nginx

# Create Nginx config
sudo nano /etc/nginx/sites-available/crm
```

Nginx configuration:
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

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Database Backup Strategy

### Automated Backup Script
Create `backup.sh`:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
mkdir -p $BACKUP_DIR

# Copy database
cp data/app.db $BACKUP_DIR/app_$DATE.db

# Keep only last 7 days of backups
find $BACKUP_DIR -name "app_*.db" -mtime +7 -delete

echo "Backup completed: app_$DATE.db"
```

### Cron Job
```bash
# Add to crontab
crontab -e

# Add this line for daily backups at 2 AM
0 2 * * * /path/to/backup.sh
```

---

## Monitoring Setup

### Health Check Endpoint
Your app already has `/api/settings` which can be used for health checks.

### Log Monitoring
```bash
# View application logs
docker-compose logs -f

# Or with Docker
docker logs -f crm-app
```

### Performance Monitoring
Consider adding:
- PM2 for process management
- New Relic or DataDog for APM
- Uptime monitoring with Pingdom or UptimeRobot
