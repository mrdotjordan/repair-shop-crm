# 🚀 Quick Deployment Guide

## Option 1: Docker Deployment (Recommended)

### Prerequisites
- Docker installed on your server
- Domain name (optional)

### Quick Start
```bash
# 1. Make deployment script executable
chmod +x deploy-production.sh

# 2. Run deployment
./deploy-production.sh

# 3. Access your CRM at http://your-server:4000
```

### Manual Docker Commands
```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop application
docker-compose down

# Update application
docker-compose pull && docker-compose up -d
```

---

## Option 2: Cloud Platform Deployment

### Railway (Easiest)
1. Go to [railway.app](https://railway.app)
2. Connect your GitHub repository
3. Deploy automatically
4. Set environment variables: `NODE_ENV=production`

### DigitalOcean App Platform
1. Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
2. Create new app from GitHub
3. Set build command: `npm run build`
4. Set run command: `node server/index.js`

### Render
1. Go to [render.com](https://render.com)
2. Connect GitHub repository
3. Choose "Web Service"
4. Set build command: `npm run build`
5. Set start command: `node server/index.js`

---

## Production Checklist

### Before Deployment
- [ ] Change default passwords in database
- [ ] Set up domain name
- [ ] Configure SSL certificate
- [ ] Set up database backups
- [ ] Test locally with Docker

### After Deployment
- [ ] Test all functionality
- [ ] Set up monitoring
- [ ] Configure automated backups
- [ ] Set up log rotation
- [ ] Test restore from backup

---

## Troubleshooting

### Common Issues
1. **Port already in use**: Change PORT environment variable
2. **Database permissions**: Ensure data directory is writable
3. **Build failures**: Check Node.js version compatibility
4. **Static files not loading**: Verify public directory exists

### Health Check
```bash
# Test if application is running
curl http://your-server:4000/api/settings

# Should return JSON with settings
```

### Logs
```bash
# Docker logs
docker-compose logs -f

# Or direct Docker
docker logs -f crm-app
```

---

## Security Recommendations

1. **Use HTTPS**: Set up SSL certificate
2. **Firewall**: Restrict access to necessary ports only
3. **Updates**: Keep dependencies updated
4. **Backups**: Regular database backups
5. **Monitoring**: Set up uptime monitoring

---

## Support

If you encounter issues:
1. Check the logs first
2. Verify all prerequisites are installed
3. Test with Docker locally first
4. Check the troubleshooting section above
