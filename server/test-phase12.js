/**
 * Phase 12: Activity Logs & Audit Trail System Verification Test Suite
 * Covers all 21 test criteria specified in Phase 12 requirements.
 */

import http from 'http';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

let ioClient;
try {
  const mod = await import('socket.io-client');
  ioClient = mod.io || mod.default;
} catch (e) {
  try {
    const mod = await import('./node_modules/socket.io-client/build/esm/index.js');
    ioClient = mod.io || mod.default;
  } catch (e2) {
    const mod = await import('../client/node_modules/socket.io-client/build/esm/index.js');
    ioClient = mod.io || mod.default;
  }
}

const BASE_URL = 'http://127.0.0.1:5000';
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

function postRequest(urlPath, data, token = null) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      `${BASE_URL}${urlPath}`,
      { method: 'POST', headers },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function getRequest(urlPath, token = null) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      `${BASE_URL}${urlPath}`,
      { method: 'GET', headers },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

function putRequest(urlPath, data = {}, token = null) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      `${BASE_URL}${urlPath}`,
      { method: 'PUT', headers },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function deleteRequest(urlPath, token = null) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      `${BASE_URL}${urlPath}`,
      { method: 'DELETE', headers },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

function connectSocket(token) {
  return new Promise((resolve) => {
    const socket = ioClient(BASE_URL, {
      auth: token ? { token } : {},
      transports: ['websocket'],
      reconnection: false,
      timeout: 4000,
    });

    let settled = false;

    socket.on('connect', () => {
      if (!settled) {
        settled = true;
        resolve({ success: true, socket });
      }
    });

    socket.on('connect_error', (err) => {
      if (!settled) {
        settled = true;
        resolve({ success: false, error: err, socket });
      }
    });

    setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ success: false, error: new Error('Socket timed out'), socket });
      }
    }, 4500);
  });
}

async function runPhase12Tests() {
  console.log('=====================================================');
  console.log('📜 STARTING PHASE 12 ACTIVITY LOGS & AUDIT TRAIL TESTS');
  console.log('=====================================================');

  const stamp = Date.now().toString().slice(-6);

  // Setup: Register Test Users
  console.log('\n--- Setup: Registering Test Users for Phase 12 ---');
  const userA = (
    await postRequest('/api/auth/register', {
      fullName: 'Alice Auditor',
      username: `alice_audit_${stamp}`,
      email: `alice_audit_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userA.token && userA.user, 'Owner Alice registered with token');

  const userB = (
    await postRequest('/api/auth/register', {
      fullName: 'Bob Auditor',
      username: `bob_audit_${stamp}`,
      email: `bob_audit_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userB.token && userB.user, 'Member Bob registered with token');

  const userC = (
    await postRequest('/api/auth/register', {
      fullName: 'Charlie Unrelated',
      username: `charlie_audit_${stamp}`,
      email: `charlie_audit_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userC.token && userC.user, 'Unrelated Charlie registered with token');

  // Test 1: ActivityLog Model creation & MongoDB direct inspection
  console.log('\n--- Test 1: ActivityLog Model Creation & Schema Verification ---');
  await mongoose.connect(MONGO_URI);
  const collections = await mongoose.connection.db.listCollections().toArray();
  const hasActivityLogs = collections.some((c) => c.name === 'activitylogs');
  assert(hasActivityLogs || mongoose.models.ActivityLog, 'ActivityLog model & collection configured successfully');

  // Test 2: Project Creation Activity
  console.log('\n--- Test 2: Project Creation Activity ---');
  const projRes = await postRequest(
    '/api/projects',
    {
      name: `Audit Project ${stamp}`,
      description: 'Audit trail test project',
      category: 'Audit & Compliance',
    },
    userA.token
  );
  assert(projRes.status === 201, 'Project created by Alice (HTTP 201)');
  const projectId = projRes.data.project.id || projRes.data.project._id;

  // Add Bob to project so Bob can access activity logs
  await postRequest(
    `/api/projects/${projectId}/members`,
    { userId: userB.user._id },
    userA.token
  );

  // Fetch activities
  let activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  assert(activitiesRes.status === 200, 'GET /api/activity/:projectId returns HTTP 200');
  const projectCreatedAct = activitiesRes.data.activities.find((a) => a.action === 'project_created');
  assert(projectCreatedAct !== undefined, 'Activity "project_created" was logged automatically');
  assert(projectCreatedAct.entityType === 'project', 'Project activity entityType is "project"');

  // Connect Bob socket to project room for real-time activity verification
  const bobConn = await connectSocket(userB.token);
  let liveActivityReceived = null;
  if (bobConn.success) {
    bobConn.socket.emit('join_project', projectId);
    bobConn.socket.on('new_activity', (act) => {
      liveActivityReceived = act;
    });
  }

  // Test 3: Task Creation Activity
  console.log('\n--- Test 3: Task Creation Activity ---');
  const taskRes = await postRequest(
    '/api/tasks',
    {
      title: `Audit Task 1 ${stamp}`,
      description: 'First audit sprint task',
      project: projectId,
      status: 'todo',
      priority: 'high',
      assignedTo: userB.user._id,
    },
    userA.token
  );
  assert(taskRes.status === 201, 'Task created by Alice (HTTP 201)');
  const taskId = taskRes.data.task._id || taskRes.data.task.id;

  activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  const taskCreatedAct = activitiesRes.data.activities.find((a) => a.action === 'task_created');
  assert(taskCreatedAct !== undefined, 'Activity "task_created" was logged automatically');
  assert(taskCreatedAct.entityType === 'task', 'Task activity entityType is "task"');

  // Test 4: Task Update Activity
  console.log('\n--- Test 4: Task Update Activity ---');
  const taskUpdateRes = await putRequest(
    `/api/tasks/${taskId}`,
    {
      title: `Audit Task 1 Updated ${stamp}`,
      description: 'Modified task description for audit trail',
    },
    userA.token
  );
  assert(taskUpdateRes.status === 200, 'Task updated by Alice (HTTP 200)');

  activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  const taskUpdatedAct = activitiesRes.data.activities.find((a) => a.action === 'task_updated');
  assert(taskUpdatedAct !== undefined, 'Activity "task_updated" was logged automatically');

  // Test 5: Task Assignment Activity
  console.log('\n--- Test 5: Task Assignment Activity ---');
  const taskAssignAct = activitiesRes.data.activities.find(
    (a) => a.action === 'task_assigned' || a.action === 'task_reassigned'
  );
  assert(taskAssignAct !== undefined, 'Activity "task_assigned" was logged automatically');

  // Test 6: Task Completion Activity
  console.log('\n--- Test 6: Task Completion Activity ---');
  const completeRes = await putRequest(
    `/api/tasks/${taskId}`,
    { status: 'done' },
    userB.token
  );
  assert(completeRes.status === 200, 'Task marked completed (HTTP 200)');

  activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  const taskCompletedAct = activitiesRes.data.activities.find((a) => a.action === 'task_completed');
  assert(taskCompletedAct !== undefined, 'Activity "task_completed" was logged automatically');

  // Test 7: Comment Activity
  console.log('\n--- Test 7: Comment Activity ---');
  const commentRes = await postRequest(
    `/api/tasks/${taskId}/comments`,
    { content: `Audit comment test content ${stamp}` },
    userB.token
  );
  assert(commentRes.status === 201, 'Comment added by Bob (HTTP 201)');

  activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  const commentCreatedAct = activitiesRes.data.activities.find((a) => a.action === 'comment_created');
  assert(commentCreatedAct !== undefined, 'Activity "comment_created" was logged automatically');
  assert(commentCreatedAct.entityType === 'comment', 'Comment activity entityType is "comment"');

  // Test 8: Member Addition Activity
  console.log('\n--- Test 8: Member Addition Activity ---');
  const memberAct = activitiesRes.data.activities.find((a) => a.action === 'member_added');
  assert(memberAct !== undefined, 'Activity "member_added" was logged automatically');
  assert(memberAct.entityType === 'member', 'Member activity entityType is "member"');

  // Test 9: Invitation Activity
  console.log('\n--- Test 9: Invitation Activity ---');
  const inviteRes = await postRequest(
    `/api/projects/${projectId}/invitations`,
    { userId: userC.user._id },
    userA.token
  );
  assert(inviteRes.status === 201, 'Invitation sent to Charlie (HTTP 201)');

  activitiesRes = await getRequest(`/api/activity/${projectId}`, userA.token);
  const inviteSentAct = activitiesRes.data.activities.find((a) => a.action === 'invitation_sent');
  assert(inviteSentAct !== undefined, 'Activity "invitation_sent" was logged automatically');
  assert(inviteSentAct.entityType === 'invitation', 'Invitation activity entityType is "invitation"');

  // Test 10: Project Membership Authorization
  console.log('\n--- Test 10: Authorized Project Member Access ---');
  const bobActivityRes = await getRequest(`/api/activity/${projectId}`, userB.token);
  assert(bobActivityRes.status === 200, 'Authorized member Bob can view project activity logs');
  assert(bobActivityRes.data.activities.length > 0, 'Bob retrieved non-empty activity history');

  // Test 11: Unauthorized Activity Access Rejection
  console.log('\n--- Test 11: Unauthorized Activity Access Rejection ---');
  const charlieActivityRes = await getRequest(`/api/activity/${projectId}`, userC.token);
  assert(
    charlieActivityRes.status === 403,
    'Unauthorized user Charlie rejected with HTTP 403 Forbidden'
  );

  // Test 12: Invalid ObjectId Rejection
  console.log('\n--- Test 12: Invalid ObjectId Rejection ---');
  const invalidIdRes = await getRequest('/api/activity/invalid_id_format_123', userA.token);
  assert(invalidIdRes.status === 400, 'Invalid project ID rejected with HTTP 400 Bad Request');

  // Test 13: Pagination Support
  console.log('\n--- Test 13: Pagination Support ---');
  const pagedRes = await getRequest(`/api/activity/${projectId}?page=1&limit=3`, userA.token);
  assert(pagedRes.status === 200, 'Paginated request returns HTTP 200');
  assert(pagedRes.data.count <= 3, `Count respects limit=3 (got ${pagedRes.data.count})`);
  assert(pagedRes.data.totalPages >= 2, `Total pages calculated correctly (${pagedRes.data.totalPages})`);
  assert(pagedRes.data.currentPage === 1, 'Current page returned correctly');

  // Test 14: Action Filtering
  console.log('\n--- Test 14: Action Filtering ---');
  const actionFilterRes = await getRequest(
    `/api/activity/${projectId}?action=task_created`,
    userA.token
  );
  assert(actionFilterRes.status === 200, 'Action filtered request returns HTTP 200');
  assert(
    actionFilterRes.data.activities.every((a) => a.action === 'task_created'),
    'All returned records match action filter "task_created"'
  );

  // Test 15: Entity Filtering
  console.log('\n--- Test 15: Entity Filtering ---');
  const entityFilterRes = await getRequest(
    `/api/activity/${projectId}?entityType=comment`,
    userA.token
  );
  assert(entityFilterRes.status === 200, 'Entity filtered request returns HTTP 200');
  assert(
    entityFilterRes.data.activities.every((a) => a.entityType === 'comment'),
    'All returned records match entityType filter "comment"'
  );

  // Test 16: Recent Activity Endpoint
  console.log('\n--- Test 16: Recent Activity Endpoint ---');
  const recentRes = await getRequest(`/api/activity/${projectId}/recent`, userA.token);
  assert(recentRes.status === 200, 'GET /api/activity/:projectId/recent returns HTTP 200');
  assert(recentRes.data.activities.length <= 10, 'Recent activities endpoint returns at most 10 records');

  // Test 17: User Activity Endpoint
  console.log('\n--- Test 17: User Activity Endpoint ---');
  const userMeRes = await getRequest('/api/activity/user/me', userA.token);
  assert(userMeRes.status === 200, 'GET /api/activity/user/me returns HTTP 200');
  assert(
    userMeRes.data.activities.every((a) => (a.user?._id || a.user).toString() === userA.user._id.toString()),
    'All user activities match authenticated user ID'
  );

  // Test 18: Real-Time Activity Delivery via Socket.IO
  console.log('\n--- Test 18: Real-Time Activity Delivery via Socket.IO ---');
  // Trigger a new task update to verify live socket emission
  await putRequest(
    `/api/tasks/${taskId}`,
    { priority: 'urgent' },
    userA.token
  );
  await new Promise((r) => setTimeout(r, 1000));

  assert(
    liveActivityReceived !== null,
    'Bob received real-time new_activity event via Socket.IO in project room'
  );
  assert(
    liveActivityReceived?.project?.toString() === projectId.toString(),
    'Live activity references correct project ID'
  );

  // Test 19: Duplicate Activity Prevention
  console.log('\n--- Test 19: Duplicate Activity Prevention ---');
  // Rapid consecutive calls should be deduplicated
  const actModule = await import('./src/controllers/activity.controller.js');
  const log1 = await actModule.createActivityLog({
    user: userA.user._id,
    project: projectId,
    action: 'task_updated',
    entityType: 'task',
    entityId: taskId,
    description: `Exact rapid duplicate test description ${stamp}`,
  });
  const log2 = await actModule.createActivityLog({
    user: userA.user._id,
    project: projectId,
    action: 'task_updated',
    entityType: 'task',
    entityId: taskId,
    description: `Exact rapid duplicate test description ${stamp}`,
  });
  assert(log1 !== null, 'Initial activity recorded');
  assert(log2 === null, 'Identical rapid activity correctly blocked to prevent duplicates');

  // Test 20: Activity Immutability
  console.log('\n--- Test 20: Activity Immutability Enforcement ---');
  const dummyLogId = projectCreatedAct._id || projectCreatedAct.id;
  const putRes = await putRequest(`/api/activity/${dummyLogId}`, { description: 'Tampered description' }, userA.token);
  assert(
    putRes.status === 403,
    `PUT /api/activity/:id rejected with HTTP 403 Forbidden: "${putRes.data?.message}"`
  );

  const delRes = await deleteRequest(`/api/activity/${dummyLogId}`, userA.token);
  assert(
    delRes.status === 403,
    `DELETE /api/activity/:id rejected with HTTP 403 Forbidden: "${delRes.data?.message}"`
  );

  // Test 21: Existing Phase 1–11 Functionality Remains Unaffected
  console.log('\n--- Test 21: Existing Phase 1–11 Functionality Verification ---');
  const authMe = await getRequest('/api/auth/me', userA.token);
  assert(authMe.status === 200 && authMe.data.user, 'Authentication GET /api/auth/me working');

  const myNotifs = await getRequest('/api/notifications', userB.token);
  assert(myNotifs.status === 200 && Array.isArray(myNotifs.data.notifications), 'Notifications API functioning');

  const myProjects = await getRequest('/api/projects', userA.token);
  assert(myProjects.status === 200 && Array.isArray(myProjects.data.projects), 'Projects API functioning');

  // Clean up
  if (bobConn.socket) bobConn.socket.disconnect();
  await mongoose.disconnect();

  console.log('\n=====================================================');
  console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('=====================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase12Tests().catch((err) => {
  console.error('Unhandled test suite error:', err);
  process.exit(1);
});
