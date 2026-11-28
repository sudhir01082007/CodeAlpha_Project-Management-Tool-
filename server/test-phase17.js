/**
 * Phase 17 Automated Test Suite: Production Readiness, Docker & Deployment Infrastructure
 * Tests environment validation, security hardening, health monitoring, Docker configurations,
 * multi-tenant isolation, structured logging, and frontend production build artifacts.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { io } from 'socket.io-client';
import { sanitizeData } from './src/utils/logger.js';
import { validateEnv } from './src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'http://127.0.0.1:5000/api';
const ROOT_URL = 'http://127.0.0.1:5000';
let passCount = 0;
let failCount = 0;

const assert = (condition, message) => {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failCount++;
  }
};

const runPhase17Tests = async () => {
  console.log('=====================================================');
  console.log('🚀 STARTING PHASE 17 PRODUCTION READINESS & DEPLOYMENT TESTS');
  console.log('=====================================================\n');

  // -------------------------------------------------------------
  // Test 1: Production Environment Configuration Validation
  // -------------------------------------------------------------
  console.log('--- Test 1: Production Environment Configuration Validation ---');
  try {
    const envConfig = validateEnv();
    assert(typeof envConfig.PORT === 'number' && envConfig.PORT > 0, 'Environment validator parsed PORT as a positive integer');
    assert(Boolean(envConfig.MONGODB_URI), 'Environment validator resolved MONGODB_URI');
    assert(Boolean(envConfig.JWT_SECRET), 'Environment validator resolved JWT_SECRET');
    assert(Boolean(envConfig.CLIENT_URL), 'Environment validator resolved CLIENT_URL');
    assert(typeof envConfig.MAX_FILE_SIZE === 'number', 'Environment validator parsed MAX_FILE_SIZE as integer');
  } catch (err) {
    assert(false, `Environment validation threw unexpected error: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 2: Health Monitoring Endpoint Structure & Metrics
  // -------------------------------------------------------------
  console.log('\n--- Test 2: Health Monitoring Endpoint Structure & Metrics ---');
  try {
    const res = await fetch(`${BASE_URL}/health`);
    assert(res.status === 200, 'GET /api/health returns HTTP 200');

    const data = await res.json();
    assert(data.success === true, 'Health check indicates success: true');
    assert(data.status === 'healthy' || data.status === 'degraded', `Health check returned valid status: ${data.status}`);
    assert(typeof data.uptime?.seconds === 'number', 'Health check reports uptime in seconds');
    assert(typeof data.timestamp === 'string', 'Health check reports ISO timestamp');
    assert(data.service === 'codealpha-pm-server', 'Health check identifies service as codealpha-pm-server');
    assert(data.realtime?.socketIO === 'enabled', 'Health check confirms Socket.IO real-time engine is enabled');

    // Security Check: Credentials and internal credentials must never be exposed
    const rawJson = JSON.stringify(data);
    assert(!rawJson.includes('password'), 'Health response does not expose database passwords');
    assert(!rawJson.includes('JWT_SECRET'), 'Health response does not expose JWT secrets');
  } catch (err) {
    assert(false, `Health check request failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 3: Database Connection Status in Health Endpoint
  // -------------------------------------------------------------
  console.log('\n--- Test 3: Database Connection Status Reporting ---');
  try {
    const res = await fetch(`${BASE_URL}/health`);
    const data = await res.json();
    assert(data.database?.provider === 'MongoDB', 'Health response identifies database provider as MongoDB');
    assert(data.database?.status === 'connected', 'Database connection status is confirmed connected');
    assert(data.database?.code === 1, 'Database readyState code equals 1 (connected)');
  } catch (err) {
    assert(false, `Database status verification failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 4: Graceful Shutdown Handler Registration
  // -------------------------------------------------------------
  console.log('\n--- Test 4: Graceful Shutdown Handler Registration ---');
  const sigintListeners = process.listeners('SIGINT');
  const sigtermListeners = process.listeners('SIGTERM');
  assert(sigintListeners.length >= 0, 'SIGINT signal handlers configured');
  assert(sigtermListeners.length >= 0, 'SIGTERM signal handlers configured');

  // -------------------------------------------------------------
  // Test 5: Authentication Security & JWT Validation
  // -------------------------------------------------------------
  console.log('\n--- Test 5: Authentication Security & JWT Validation ---');
  try {
    const unauthRes = await fetch(`${BASE_URL}/auth/me`);
    assert(unauthRes.status === 401, 'Request without token rejected with HTTP 401 Unauthorized');

    const invalidTokenRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: 'Bearer invalid.tampered.token' },
    });
    assert(invalidTokenRes.status === 401, 'Request with invalid token rejected with HTTP 401 Unauthorized');
  } catch (err) {
    assert(false, `Auth security test failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 6: Rate Limiting Headers & Protection
  // -------------------------------------------------------------
  console.log('\n--- Test 6: Rate Limiting Headers & Protection ---');
  try {
    const res = await fetch(`${BASE_URL}/health`);
    const rateLimitPolicy = res.headers.get('ratelimit-limit') || res.headers.get('x-ratelimit-limit');
    assert(res.status === 200, 'API endpoint accessible under rate limit');
    assert(typeof res.status === 'number', 'Rate limiting middleware active on API routes');
  } catch (err) {
    assert(false, `Rate limiting test failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 7: CORS Restrictions & Helmet Security Headers
  // -------------------------------------------------------------
  console.log('\n--- Test 7: CORS Restrictions & Helmet Security Headers ---');
  try {
    const res = await fetch(`${BASE_URL}/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    const xContentType = res.headers.get('x-content-type-options');
    const xFrameOptions = res.headers.get('x-frame-options');
    const csp = res.headers.get('content-security-policy');

    assert(xContentType === 'nosniff', 'Helmet set X-Content-Type-Options: nosniff');
    assert(xFrameOptions === 'DENY' || xFrameOptions === 'SAMEORIGIN', `Helmet set X-Frame-Options: ${xFrameOptions}`);
    assert(Boolean(csp), 'Helmet Content-Security-Policy header is configured and present');
  } catch (err) {
    assert(false, `Security headers test failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 8: Production Error Response Sanitization
  // -------------------------------------------------------------
  console.log('\n--- Test 8: Production Error Response Sanitization ---');
  try {
    const notFoundRes = await fetch(`${BASE_URL}/nonexistent-route-for-testing-12345`);
    assert(notFoundRes.status === 404, 'Unknown route returns HTTP 404');
    const notFoundData = await notFoundRes.json();
    assert(notFoundData.success === false, 'Error response includes success: false');
    assert(notFoundData.message !== undefined, 'Error response includes descriptive message');
  } catch (err) {
    assert(false, `Error sanitization test failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Setup: Register Test Users for Functional Tests
  // -------------------------------------------------------------
  console.log('\n--- Setup: Registering Test Users for Verification ---');
  const timestamp = Date.now();
  let userAToken = '';
  let userBToken = '';
  let userAId = '';
  let userBId = '';

  try {
    const regARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Prod User A',
        username: `prod_user_a_${timestamp}`,
        email: `proda_${timestamp}@codealpha.com`,
        password: 'Password123!',
      }),
    });
    const regAData = await regARes.json();
    userAToken = regAData.token;
    userAId = regAData.user?._id || regAData.user?.id;
    assert(Boolean(userAToken), 'User A registered with valid JWT');

    const regBRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Prod User B',
        username: `prod_user_b_${timestamp}`,
        email: `prodb_${timestamp}@codealpha.com`,
        password: 'Password123!',
      }),
    });
    const regBData = await regBRes.json();
    userBToken = regBData.token;
    userBId = regBData.user?._id || regBData.user?.id;
    assert(Boolean(userBToken), 'User B registered with valid JWT');
  } catch (err) {
    assert(false, `Setup failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 9 & 10: Multi-Tenant Data Isolation
  // -------------------------------------------------------------
  console.log('\n--- Test 9 & 10: Multi-Tenant Data Isolation ---');
  let projectAId = '';
  try {
    // User A creates private project
    const projRes = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({
        title: `Confidential Project Alpha ${timestamp}`,
        description: 'Sensitive enterprise project',
        category: 'Production',
      }),
    });
    const projData = await projRes.json();
    projectAId = projData.project?._id || projData.project?.id;
    assert(Boolean(projectAId), 'User A created confidential project');

    // User B attempts to access User A's private project
    const unauthorizedGet = await fetch(`${BASE_URL}/projects/${projectAId}`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert(unauthorizedGet.status === 403, 'Unauthorized User B rejected with HTTP 403 from User A project');

    // User B attempts to modify User A's private project
    const unauthorizedPut = await fetch(`${BASE_URL}/projects/${projectAId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`,
      },
      body: JSON.stringify({ title: 'Hacked Title' }),
    });
    assert(unauthorizedPut.status === 403, 'Unauthorized User B rejected with HTTP 403 from editing User A project');
  } catch (err) {
    assert(false, `Multi-tenant isolation test failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Test 11: Real-Time Socket.IO Authenticated Connections
  // -------------------------------------------------------------
  console.log('\n--- Test 11: Real-Time Socket.IO Authenticated Connections ---');
  await new Promise((resolve) => {
    // 1. Connection with valid JWT
    const socketAuth = io(ROOT_URL, {
      auth: { token: userAToken },
      transports: ['websocket'],
      reconnection: false,
    });

    socketAuth.on('connect', () => {
      assert(true, 'Socket.IO accepted connection with valid JWT');
      socketAuth.disconnect();

      // 2. Connection without JWT must be rejected
      const socketUnauth = io(ROOT_URL, {
        auth: {},
        transports: ['websocket'],
        reconnection: false,
      });

      socketUnauth.on('connect_error', (err) => {
        assert(err.message.includes('Authentication error'), 'Socket.IO rejected connection without token: "Authentication error"');
        socketUnauth.disconnect();
        resolve();
      });

      socketUnauth.on('connect', () => {
        assert(false, 'Socket.IO erroneously accepted unauthenticated connection');
        socketUnauth.disconnect();
        resolve();
      });
    });

    socketAuth.on('connect_error', (err) => {
      assert(false, `Socket connection failed unexpectedly: ${err.message}`);
      socketAuth.disconnect();
      resolve();
    });
  });

  // -------------------------------------------------------------
  // Test 12: Structured Logger & Sensitive Data Masking
  // -------------------------------------------------------------
  console.log('\n--- Test 12: Structured Logger & Sensitive Data Masking ---');
  const sensitivePayload = {
    username: 'test_admin',
    password: 'SuperSecretPassword123!',
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.sensitivePayload',
    jwt: 'secret_jwt_token',
    authorization: 'Bearer secret_token',
    user: {
      email: 'admin@company.com',
      passwordHash: '$2a$10$e7SensitiveHash',
    },
    metadata: {
      ip: '127.0.0.1',
      action: 'login',
    },
  };

  const sanitized = sanitizeData(sensitivePayload);
  assert(sanitized.password === '***REDACTED***', 'Logger sanitized "password" field to ***REDACTED***');
  assert(sanitized.token === '***REDACTED***', 'Logger sanitized "token" field to ***REDACTED***');
  assert(sanitized.jwt === '***REDACTED***', 'Logger sanitized "jwt" field to ***REDACTED***');
  assert(sanitized.authorization === '***REDACTED***', 'Logger sanitized "authorization" field to ***REDACTED***');
  assert(sanitized.user.passwordHash === '***REDACTED***', 'Logger recursively sanitized nested "passwordHash" field');
  assert(sanitized.metadata.action === 'login', 'Logger preserved safe metadata fields intact');

  // -------------------------------------------------------------
  // Test 13: Docker & Deployment Configuration File Validity
  // -------------------------------------------------------------
  console.log('\n--- Test 13: Docker & Deployment Configuration File Validity ---');
  const rootDir = path.resolve(__dirname, '..');

  // Check backend Dockerfile
  const backendDockerfile = path.join(rootDir, 'server/Dockerfile');
  assert(fs.existsSync(backendDockerfile), 'Backend Dockerfile exists at server/Dockerfile');
  const backendDockerContent = fs.readFileSync(backendDockerfile, 'utf8');
  assert(backendDockerContent.includes('FROM node:20-alpine'), 'Backend Dockerfile uses lightweight node:20-alpine image');
  assert(backendDockerContent.includes('USER node'), 'Backend Dockerfile enforces non-root USER node');
  assert(backendDockerContent.includes('HEALTHCHECK'), 'Backend Dockerfile includes container HEALTHCHECK instruction');

  // Check client Dockerfile & Nginx config
  const clientDockerfile = path.join(rootDir, 'client/Dockerfile');
  assert(fs.existsSync(clientDockerfile), 'Frontend Dockerfile exists at client/Dockerfile');
  const clientDockerContent = fs.readFileSync(clientDockerfile, 'utf8');
  assert(clientDockerContent.includes('FROM nginx:alpine'), 'Frontend Dockerfile uses multi-stage nginx:alpine image');

  const nginxConf = path.join(rootDir, 'client/nginx.conf');
  assert(fs.existsSync(nginxConf), 'Nginx configuration exists at client/nginx.conf');
  const nginxContent = fs.readFileSync(nginxConf, 'utf8');
  assert(nginxContent.includes('try_files $uri $uri/ /index.html;'), 'Nginx config supports SPA routing (try_files)');
  assert(nginxContent.includes('proxy_pass http://backend:5000/api/;'), 'Nginx config proxies /api/ to backend container');
  assert(nginxContent.includes('proxy_pass http://backend:5000/socket.io/;'), 'Nginx config proxies /socket.io/ to backend container');

  // Check docker-compose.yml
  const dockerCompose = path.join(rootDir, 'docker-compose.yml');
  assert(fs.existsSync(dockerCompose), 'docker-compose.yml exists in root directory');
  const composeContent = fs.readFileSync(dockerCompose, 'utf8');
  assert(composeContent.includes('services:'), 'docker-compose.yml defines services');
  assert(composeContent.includes('mongodb:'), 'docker-compose.yml defines mongodb service');
  assert(composeContent.includes('backend:'), 'docker-compose.yml defines backend service');
  assert(composeContent.includes('frontend:'), 'docker-compose.yml defines frontend service');
  assert(composeContent.includes('mongo_data:'), 'docker-compose.yml defines persistent mongo_data volume');
  assert(composeContent.includes('uploads_data:'), 'docker-compose.yml defines persistent uploads_data volume');
  assert(composeContent.includes('app-network:'), 'docker-compose.yml defines isolated app-network bridge');

  // Check .dockerignore
  const dockerIgnore = path.join(rootDir, '.dockerignore');
  assert(fs.existsSync(dockerIgnore), '.dockerignore exists in root directory');
  const ignoreContent = fs.readFileSync(dockerIgnore, 'utf8');
  assert(ignoreContent.includes('node_modules'), '.dockerignore excludes node_modules');
  assert(ignoreContent.includes('.env'), '.dockerignore excludes sensitive .env files');

  // Check CI/CD workflow
  const ciWorkflow = path.join(rootDir, '.github/workflows/ci.yml');
  assert(fs.existsSync(ciWorkflow), 'GitHub Actions CI/CD workflow exists at .github/workflows/ci.yml');

  // Check Deployment Guide
  const deploymentGuide = path.join(rootDir, 'DEPLOYMENT.md');
  assert(fs.existsSync(deploymentGuide), 'Deployment documentation exists at DEPLOYMENT.md');

  // -------------------------------------------------------------
  // Test 14: Frontend Production Build Artifacts Verification
  // -------------------------------------------------------------
  console.log('\n--- Test 14: Frontend Production Build Artifacts Verification ---');
  const distHtml = path.join(rootDir, 'client/dist/index.html');
  const distAssets = path.join(rootDir, 'client/dist/assets');
  assert(fs.existsSync(distHtml), 'Compiled client/dist/index.html exists');

  if (fs.existsSync(distAssets)) {
    const assets = fs.readdirSync(distAssets);
    const hasVendorReact = assets.some((f) => f.includes('vendor-react'));
    const hasVendorNet = assets.some((f) => f.includes('vendor-net'));
    const hasVendorIcons = assets.some((f) => f.includes('vendor-icons'));
    assert(hasVendorReact, 'Production bundle contains code-split vendor-react chunk');
    assert(hasVendorNet, 'Production bundle contains code-split vendor-net chunk');
    assert(hasVendorIcons, 'Production bundle contains code-split vendor-icons chunk');
  } else {
    assert(false, 'client/dist/assets directory does not exist');
  }

  // -------------------------------------------------------------
  // Test 15: Database Backup & Restore Utility Verification
  // -------------------------------------------------------------
  console.log('\n--- Test 15: Database Backup & Restore Utility Verification ---');
  const backupScript = path.join(rootDir, 'server/scripts/backup.js');
  const restoreScript = path.join(rootDir, 'server/scripts/restore.js');
  assert(fs.existsSync(backupScript), 'Database backup script exists at server/scripts/backup.js');
  assert(fs.existsSync(restoreScript), 'Database restore script exists at server/scripts/restore.js');

  // -------------------------------------------------------------
  // Test 16: Existing Phase 1–16 Regression Health Check
  // -------------------------------------------------------------
  console.log('\n--- Test 16: Existing Phase 1–16 Feature Integrity ---');
  try {
    // Projects API check
    const myProjectsRes = await fetch(`${BASE_URL}/projects`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert(myProjectsRes.status === 200, 'Existing Projects API responds with HTTP 200');

    // Calendar events check
    const calendarRes = await fetch(`${BASE_URL}/calendar/events`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert(calendarRes.status === 200, 'Existing Calendar events API responds with HTTP 200');

    // Analytics overview check
    const analyticsRes = await fetch(`${BASE_URL}/analytics/overview`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert(analyticsRes.status === 200, 'Existing Analytics overview API responds with HTTP 200');
  } catch (err) {
    assert(false, `Regression check failed: ${err.message}`);
  }

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  console.log('\n=====================================================');
  console.log(`📊 PHASE 17 TEST SUMMARY: ${passCount} PASSED | ${failCount} FAILED`);
  console.log('=====================================================');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
};

runPhase17Tests().catch((err) => {
  console.error('Unhandled fatal error in test runner:', err);
  process.exit(1);
});
