# CodeAlpha Project Management Tool

A modern, production-ready, full-stack collaborative project management platform built for the **CodeAlpha Full Stack Development Internship**.

---

## 🚀 Project Overview

The **CodeAlpha Project Management Tool** is an enterprise-grade collaborative SaaS application engineered across 17 structured phases:

- **Phase 1: Project Setup & Architecture:** Express.js REST API, Mongoose ORM, CORS, Socket.IO, and health monitoring.
- **Phase 2: Frontend UI & SaaS Design System:** React 18, React Router, dark navy navigation, responsive layouts, and interactive modals.
- **Phase 3: Authentication & Security:** User model, bcryptjs password hashing, JWT stateless authorization, and route guards.
- **Phase 4: User Management & Team Directory:** Profile editing in MongoDB, username collision prevention, and directory search.
- **Phase 5: Project Management & Access Control:** Project CRUD, multi-tenant owner/member authorization, and live synchronization.
- **Phase 6: Team Collaboration & Invitations:** Invitation workflow (invite, accept, reject), membership states, and team workspaces.
- **Phase 7: Task Management & Sprint Delivery:** Task CRUD, project-member task assignment, due dates, priority tags, and My Tasks.
- **Phase 8: Advanced Task Assignment & Kanban Board:** Drag-and-drop Kanban workflow, member reassignment/unassignment, and 5-tab filters.
- **Phase 9: Task Comments & Communication:** Comment model, threaded discussions, role-based editing/moderation, and real-time updates.
- **Phase 10: Notifications System:** Notification model, 6 automatic trigger types, unread counters, and category-filtered feeds.
- **Phase 11: Real-Time Notifications & Live Updates:** Authenticated Socket.IO rooms, live delivery, and offline catch-up.
- **Phase 12: Activity Logs & Audit Trail:** Immutable project activity tracking, user audit timelines, and activity filtering.
- **Phase 13: File Management & Document Sharing:** Multer uploads, magic-byte MIME validation, project-scoped downloads, and task attachments.
- **Phase 14: Advanced Search & Global Discovery:** Unified multi-entity search engine with pagination, type filtering, and data isolation.
- **Phase 15: Analytics Dashboard & Productivity:** Real-time KPI metrics, task distribution charts, team performance analytics, and CSV exports.
- **Phase 16: Calendar, Timeline & Project Scheduling:** Month/Week/Day/Agenda calendar, native drag-and-drop rescheduling, Gantt chart with zoom levels, and milestone tracking.
- **Phase 17: Production Readiness, Docker & Deployment:** Docker multi-stage builds, Docker Compose, Nginx reverse proxy, security hardening (Helmet, rate limiting, CORS), database connection pooling and retry, backup/restore scripts, CI/CD pipeline, and deployment documentation.

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 & React Router 7 | Component-driven UI & client-side routing |
| **Build Tool** | Vite 6 | Optimized production code splitting and fast HMR |
| **Styling** | CSS3 & Design Variables | SaaS design tokens, responsive grids, transitions |
| **Icons** | Lucide React | High-quality feather-inspired SVG icons |
| **Backend** | Node.js & Express.js | Scalable REST API with security middleware |
| **Database** | MongoDB & Mongoose | Document modeling, connection pooling, compound indexing |
| **Authentication** | JWT & bcryptjs | Secure password hashing & stateless JWT |
| **Real-Time** | Socket.IO | Bidirectional event distribution and project rooms |
| **Containerization**| Docker & Docker Compose | Multi-stage container builds & orchestrated deployment |
| **Reverse Proxy** | Nginx | Static file serving, Gzip, SSL termination, and API routing |
| **CI/CD** | GitHub Actions | Automated build, test, and container validation |

---

## 🐳 Quick Start with Docker (Recommended)

Run the entire application stack (Frontend, Backend, MongoDB, and File Storage) with a single command:

```bash
# 1. Clone repository
git clone https://github.com/your-org/codealpha-pm-tool.git
cd codealpha-pm-tool

# 2. Copy production environment template
cp .env.production.example .env

# 3. Start services with Docker Compose
docker compose up -d --build
```

Access the application:
- **Web Application:** `http://localhost`
- **Backend API Health Check:** `http://localhost/api/health`

To stop the containers:
```bash
docker compose down
```

---

## 💻 Local Development Setup (Standalone)

### Prerequisites
- Node.js v20.x or higher
- MongoDB Community Server v7.0+ running on `localhost:27017`

### 1. Install Dependencies
```bash
# Install root, backend, and frontend dependencies
npm run install:all
```

### 2. Configure Environment Variables
```bash
# Server environment
cp server/.env.example server/.env

# Client environment
cp client/.env.example client/.env
```

### 3. Start Development Servers
```bash
# Start backend server (Port 5000)
npm run server

# In another terminal, start frontend client (Port 5173)
npm run client
```

---

## 🧪 Automated Testing & Quality Assurance

Run the comprehensive test suites across all project phases:

```bash
# Run Phase 17 Production Readiness Test Suite
node server/test-phase17.js

# Run Full Regression Test Suite (Phases 5 through 16)
node server/test-phase5.js
node server/test-phase6.js
node server/test-phase7.js
node server/test-phase8.js
node server/test-phase9.js
node server/test-phase10.js
node server/test-phase11.js
node server/test-phase12.js
node server/test-phase13.js
node server/test-phase14.js
node server/test-phase15.js
node server/test-phase16.js

# Verify Frontend Production Build (Vite)
npm --prefix client run build
```

---

## 📚 Deployment Documentation

For comprehensive instructions on:
- Production environment variables
- VPS and cloud deployment
- HTTPS & Let's Encrypt SSL configuration
- Automated database backups and restores
- Zero-downtime rolling updates
- Health monitoring and rollback procedures

Please see [DEPLOYMENT.md](DEPLOYMENT.md).

---

## 📄 License

This project was developed for the **CodeAlpha Full Stack Development Internship**.
All rights reserved.
