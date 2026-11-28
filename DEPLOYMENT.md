# CodeAlpha Project Management Tool – Production Deployment Guide

This document provides complete instructions for deploying, configuring, monitoring, and maintaining the **CodeAlpha Project Management Tool** in production environments.

---

## 1. System Requirements

### Hardware Requirements
- **Minimum:** 1 vCPU, 2 GB RAM, 20 GB SSD storage.
- **Recommended (100+ active users):** 2 vCPUs, 4 GB RAM, 50 GB SSD storage.

### Software Prerequisites
- **Operating System:** Ubuntu 22.04 LTS / Debian 12 / RHEL 9 (or modern Linux distribution) / Windows Server / macOS.
- **Node.js:** Node.js v20.x or v22.x LTS (if running standalone).
- **Docker Engine:** Docker Engine v24.0+ and Docker Compose v2.20+.
- **Database:** MongoDB Community Server v7.0+ or MongoDB Atlas (M10+ recommended for production).

---

## 2. Architecture Overview

```
                      +-----------------------------+
                      |   Client Browser (HTTPS)    |
                      +--------------+--------------+
                                     |
                                     v
                       +-------------+-------------+
                       |   Nginx Reverse Proxy     |
                       |  (Port 80 / 443 with SSL) |
                       +-------------+-------------+
                                     |
           +-------------------------+-------------------------+
           |                                                   |
           v                                                   v
+----------+------------+                         +------------+-------------+
|    Static UI (SPA)    |                         |    Express + Socket.IO   |
|   /usr/share/nginx    |                         |    Backend API Container |
|   Code-split Assets   |                         |         Port 5000        |
+-----------------------+                         +------------+-------------+
                                                               |
                                        +----------------------+----------------------+
                                        |                                             |
                                        v                                             v
                           +------------+-------------+                  +------------+-------------+
                           |  MongoDB Database Service |                  |  Dedicated File Storage   |
                           |       (Port 27017)       |                  |  Docker Volume (/uploads) |
                           +--------------------------+                  +---------------------------+
```

---

## 3. Environment Variables

Create `.env` based on `.env.production.example`:

```bash
cp .env.production.example .env
```

### Server Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Node execution environment (`production`, `development`, `test`) |
| `PORT` | No | `5000` | Port for Express HTTP & WebSocket server |
| `MONGODB_URI` | Yes | - | MongoDB connection string (Atlas or internal container) |
| `JWT_SECRET` | Yes | - | Cryptographically secure secret key (minimum 32 characters) |
| `JWT_EXPIRES_IN` | No | `7d` | Lifetime of authentication JWT token |
| `CLIENT_URL` | Yes | - | Fully-qualified public URL of the frontend (for CORS & Socket.IO) |
| `CORS_ORIGIN` | No | `${CLIENT_URL}` | Allowed origins for cross-origin requests |
| `SOCKET_CORS_ORIGIN`| No | `${CLIENT_URL}` | Allowed origin for Socket.IO WebSocket handshakes |
| `UPLOAD_DIR` | No | `/app/uploads` | Path to persistent storage directory for file attachments |
| `MAX_FILE_SIZE` | No | `10485760` | Maximum file size in bytes (10 MB = 10485760) |
| `LOG_LEVEL` | No | `info` | Logging verbosity (`error`, `warn`, `info`, `debug`) |
| `RATE_LIMIT_WINDOW_MS`| No| `900000` | Window for IP rate limiting in ms (15 mins = 900000) |
| `RATE_LIMIT_MAX` | No | `300` | Maximum requests allowed per IP per window |

### Frontend Build Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `/api` | API base URL. Use `/api` when proxied by Nginx |
| `VITE_SOCKET_URL` | No | `/` | Socket.IO base URL. Use `/` when proxied by Nginx |

---

## 4. Docker Deployment (Recommended)

### Step 1: Clone Repository
```bash
git clone https://github.com/your-org/codealpha-pm-tool.git
cd codealpha-pm-tool
```

### Step 2: Configure Environment
```bash
cp .env.production.example .env
# Edit .env and supply secure secrets and production domain
nano .env
```

Generate a secure 32+ character JWT secret:
```bash
openssl rand -base64 32
```

### Step 3: Launch Containers with Docker Compose
```bash
# Build and start all services in detached mode
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### Step 4: Verify Service Health
```bash
docker compose ps
docker compose logs -f backend
```

Test the health check endpoint:
```bash
curl http://localhost/api/health
```

Expected JSON response:
```json
{
  "success": true,
  "service": "codealpha-pm-server",
  "status": "healthy",
  "environment": "production",
  "database": {
    "status": "connected",
    "provider": "MongoDB"
  }
}
```

---

## 5. Standalone Production Deployment (Without Docker)

If deploying directly on a Linux VPS without Docker:

### 1. Install Node.js 20 & MongoDB
```bash
# Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Process Manager (PM2)
sudo npm install -g pm2
```

### 2. Install Dependencies & Build Frontend
```bash
# Install backend dependencies
cd server
npm ci --omit=dev

# Install frontend & build
cd ../client
npm ci
npm run build
```

### 3. Start Backend with PM2
```bash
cd ../server
pm2 start src/server.js --name "codealpha-pm-backend" --instances max --env NODE_ENV=production
pm2 save
pm2 startup
```

---

## 6. HTTPS and SSL Configuration (Nginx Reverse Proxy)

When deploying to a public domain (e.g. `pm.yourdomain.com`), configure Host Nginx with Certbot:

### Nginx Virtual Host Configuration (`/etc/nginx/sites-available/codealpha-pm`)
```nginx
server {
    listen 80;
    server_name pm.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name pm.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/pm.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/pm.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://127.0.0.1:80; # Directs to frontend container or port
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Obtain free SSL certificate via Let's Encrypt:
```bash
sudo certbot --nginx -d pm.yourdomain.com
```

---

## 7. Database Backup & Restore

The application includes built-in automated backup and restore utilities.

### Creating a Backup
```bash
node server/scripts/backup.js
```
Backups are written to `backups/backup_<timestamp>/` containing JSON dumps of all collections with metadata.

### Restoring from a Backup
```bash
node server/scripts/restore.js backups/backup_<timestamp>
```

### Setting Up Automated Nightly Cron Backups
Add to crontab (`crontab -e`):
```bash
0 2 * * * cd /path/to/app && node server/scripts/backup.js >> /var/log/pm-backup.log 2>&1
```

---

## 8. Monitoring & Health Checks

- **Application Health:** `GET https://pm.yourdomain.com/api/health`
- **Uptime Monitoring:** Configure Pingdom, UptimeKuma, or BetterUptime pointing to `/api/health`.
- **Container Logs:**
  ```bash
  docker compose logs --tail=100 -f backend
  ```
- **Resource Usage:**
  ```bash
  docker stats
  ```

---

## 9. Updating & Zero-Downtime Rolling Restarts

To deploy new updates:

```bash
# 1. Pull latest code
git pull origin main

# 2. Build and restart containers with zero downtime
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --no-deps backend frontend

# 3. Prune old unused docker images
docker image prune -f
```

---

## 10. Rollback Procedure

If a deployed version experiences issues:

```bash
# 1. Check out previous stable tag or commit
git checkout v1.0.0

# 2. Rebuild and restart containers
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

# 3. If database changes occurred, restore previous backup
node server/scripts/restore.js backups/backup_<previous-timestamp>
```

---

## 11. Security Checklist

- [x] `NODE_ENV` is set to `production`.
- [x] Stack traces hidden in all API responses.
- [x] JWT Secret is at least 32 characters and cryptographically random.
- [x] Helmet security headers active (`X-Frame-Options: DENY`, `HSTS`, `CSP`).
- [x] Rate limiting active on all API endpoints (300 req/15min) and authentication endpoints (30 req/15min).
- [x] CORS restricted to authorized domain.
- [x] MongoDB database is not exposed to the public Internet.
- [x] Container processes run as non-root user (`node`).
- [x] File uploads sanitized with magic-byte validation and stored outside client web root.
- [x] HTTPS enforced via reverse proxy with valid TLS certificate.
