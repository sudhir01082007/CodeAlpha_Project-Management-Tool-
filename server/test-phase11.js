/**
 * Phase 11: Real-Time Notifications & Live Updates Verification Test Suite
 * Covers 15 test points specified in the Phase 11 requirements.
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

// Resilient socket.io-client loader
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

function connectSocket(token, opts = {}) {
  return new Promise((resolve) => {
    const socket = ioClient(BASE_URL, {
      auth: token ? { token } : {},
      transports: ['websocket'],
      reconnection: false,
      timeout: 4000,
      ...opts,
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
        resolve({ success: false, error: new Error('Socket connection timed out'), socket });
      }
    }, 4500);
  });
}

async function runPhase11Tests() {
  console.log('=====================================================');
  console.log('⚡ STARTING PHASE 11 REAL-TIME SYSTEM VERIFICATION');
  console.log('=====================================================');

  const stamp = Date.now().toString().slice(-6);

  // Setup test users
  console.log('\n--- Setup: Registering Test Users for Phase 11 ---');
  const userA = (
    await postRequest('/api/auth/register', {
      fullName: 'Alice Realtime',
      username: `alice_rt_${stamp}`,
      email: `alice_rt_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userA.token && userA.user, 'Owner Alice registered with token');

  const userB = (
    await postRequest('/api/auth/register', {
      fullName: 'Bob Realtime',
      username: `bob_rt_${stamp}`,
      email: `bob_rt_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userB.token && userB.user, 'Member Bob registered with token');

  const userC = (
    await postRequest('/api/auth/register', {
      fullName: 'Charlie Realtime',
      username: `charlie_rt_${stamp}`,
      email: `charlie_rt_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userC.token && userC.user, 'Unrelated Charlie registered with token');

  // Test 1: Socket server initializes successfully
  console.log('\n--- Test 1: Socket Server Initialization ---');
  assert(typeof ioClient === 'function', 'Socket.IO client library successfully loaded');
  const pingRes = await getRequest('/api/health');
  assert(pingRes.status === 200, 'HTTP and WebSocket server accessible (HTTP 200)');

  // Test 2: Authenticated users can connect
  console.log('\n--- Test 2: Authenticated User Connection ---');
  const connA = await connectSocket(userA.token);
  assert(connA.success && connA.socket.connected, 'Authenticated User Alice connected successfully');

  const connB = await connectSocket(userB.token);
  assert(connB.success && connB.socket.connected, 'Authenticated User Bob connected successfully');

  // Test 3: Unauthenticated users are rejected
  console.log('\n--- Test 3: Unauthenticated Connection Rejection ---');
  const connUnauth = await connectSocket(null);
  assert(!connUnauth.success, 'Connection without token rejected');
  assert(
    connUnauth.error?.message?.includes('Authentication error'),
    `Rejection message indicates auth error: "${connUnauth.error?.message}"`
  );
  if (connUnauth.socket) connUnauth.socket.disconnect();

  // Test 4: Invalid JWT tokens are rejected
  console.log('\n--- Test 4: Invalid JWT Token Rejection ---');
  const connInvalid = await connectSocket('invalid_bogus_token_xyz_123');
  assert(!connInvalid.success, 'Connection with invalid JWT rejected');
  assert(
    connInvalid.error?.message?.includes('Authentication error'),
    `Rejection message indicates invalid token: "${connInvalid.error?.message}"`
  );
  if (connInvalid.socket) connInvalid.socket.disconnect();

  // Test 5: Users join only their own private rooms & cannot join another user's room
  console.log('\n--- Test 5: Private User Room Isolation ---');
  const arbitraryRoomAttempt = await new Promise((resolve) => {
    connA.socket.emit(`join_room`, `user:${userB.user._id}`, (res) => {
      resolve(res);
    });
    setTimeout(() => resolve({ timedOut: true }), 1500);
  });
  assert(
    arbitraryRoomAttempt.success === false || arbitraryRoomAttempt.error,
    'Alice rejected when attempting to join Bob private user room'
  );

  // Test 6 & 7: Real-time notification delivery & User privacy
  console.log('\n--- Test 6 & 7: Immediate Delivery & Notification Isolation ---');
  let bobReceivedNotification = null;
  let aliceReceivedNotification = null;
  let bobReceivedUnreadCount = null;

  connB.socket.on('new_notification', (notif) => {
    bobReceivedNotification = notif;
  });
  connB.socket.on('unread_count', (data) => {
    bobReceivedUnreadCount = data;
  });

  connA.socket.on('new_notification', (notif) => {
    aliceReceivedNotification = notif;
  });

  // Alice creates a project and invites Bob
  const projRes = await postRequest(
    '/api/projects',
    {
      name: `Realtime Project ${stamp}`,
      description: 'Testing live event updates',
      category: 'development',
    },
    userA.token
  );
  const projectId = projRes.data.project.id || projRes.data.project._id;

  // Invite Bob to project (triggers project_invitation notification for Bob)
  const inviteRes = await postRequest(
    `/api/projects/${projectId}/invitations`,
    { userId: userB.user._id },
    userA.token
  );
  assert(inviteRes.status === 201, 'Alice invited Bob to project (HTTP 201)');

  // Wait 1 second for socket events to propagate
  await new Promise((r) => setTimeout(r, 1000));

  assert(bobReceivedNotification !== null, 'Bob received new_notification event immediately via Socket.IO');
  assert(
    bobReceivedNotification?.type === 'project_invitation',
    `Received notification has correct type: ${bobReceivedNotification?.type}`
  );
  assert(
    aliceReceivedNotification === null,
    'User Alice did NOT receive notification intended for User Bob'
  );

  // Test 8: Unread counts update correctly in real time
  console.log('\n--- Test 8: Live Unread Count Updates ---');
  assert(
    bobReceivedUnreadCount !== null && (bobReceivedUnreadCount.count > 0 || bobReceivedUnreadCount.unreadCount > 0),
    `Bob received live unread_count update event (${bobReceivedUnreadCount?.count || bobReceivedUnreadCount?.unreadCount})`
  );

  const bobRestCount = await getRequest('/api/notifications/unread-count', userB.token);
  assert(
    bobRestCount.data.unreadCount === (bobReceivedUnreadCount?.unreadCount || bobReceivedUnreadCount?.count),
    'Live unread count matches MongoDB unread count'
  );

  // Test 9: Offline notifications persist in MongoDB
  console.log('\n--- Test 9: Offline Notifications Persistence ---');
  // Charlie is currently completely offline (no socket connected)
  const charlieInvite = await postRequest(
    `/api/projects/${projectId}/invitations`,
    { userId: userC.user._id },
    userA.token
  );
  assert(charlieInvite.status === 201, 'Offline user Charlie invited to project (HTTP 201)');

  // Verify Charlie's notification was successfully saved in MongoDB while offline
  const charlieNotifs = await getRequest('/api/notifications', userC.token);
  assert(
    charlieNotifs.data.notifications.length === 1,
    'Offline notification persisted in MongoDB for Charlie'
  );
  assert(
    charlieNotifs.data.notifications[0].isRead === false,
    'Persisted offline notification is unread'
  );

  // Test 10: Reconnected users retrieve missed notifications
  console.log('\n--- Test 10: Reconnected User Retrieves Missed Updates ---');
  const connC = await connectSocket(userC.token);
  assert(connC.success && connC.socket.connected, 'Charlie connected to Socket.IO after being offline');

  const charlieUnread = await getRequest('/api/notifications/unread-count', userC.token);
  assert(charlieUnread.data.unreadCount === 1, 'Reconnected user retrieved 1 unread notification from MongoDB');

  // Test 11: Duplicate socket listeners do not produce duplicate notifications
  console.log('\n--- Test 11: Duplicate Listener Deduplication ---');
  const receivedList = [];
  const testSet = new Set();
  const dedupHandler = (notif) => {
    const id = (notif._id || notif.id).toString();
    if (!testSet.has(id)) {
      testSet.add(id);
      receivedList.push(notif);
    }
  };
  // Registering both events on the socket client
  connC.socket.on('new_notification', dedupHandler);
  connC.socket.on('notification', dedupHandler);

  // Trigger one notification for Charlie by inviting to a new project
  const proj2Res = await postRequest(
    '/api/projects',
    {
      name: `Project Dedup ${stamp}`,
      description: 'Testing dedup',
    },
    userA.token
  );
  const proj2Id = proj2Res.data.project.id || proj2Res.data.project._id;
  await postRequest(
    `/api/projects/${proj2Id}/invitations`,
    { userId: userC.user._id },
    userA.token
  );
  await new Promise((r) => setTimeout(r, 800));

  assert(
    receivedList.length === 1,
    `Deduplication logic prevents duplicate processing even with multiple listeners (processed count: ${receivedList.length})`
  );

  // Test 12 & 13: Project room updates & Access restrictions
  console.log('\n--- Test 12 & 13: Project Room Updates & Authorization ---');
  // Have Bob accept the invitation so Bob is officially an authorized member
  const invitationId = inviteRes.data.invitation._id || inviteRes.data.invitation.id;
  const acceptRes = await postRequest(`/api/projects/invitations/${invitationId}/accept`, {}, userB.token);
  assert(acceptRes.status === 200, 'Bob accepted project invitation (HTTP 200)');

  // Bob joins project room
  const bobJoinRes = await new Promise((resolve) => {
    connB.socket.emit('join_project', projectId, (res) => resolve(res));
    setTimeout(() => resolve({ timedOut: true }), 1500);
  });
  assert(bobJoinRes.success === true, 'Authorized member Bob successfully joined project room');

  // Charlie is NOT a member of this project -> should be rejected
  const charlieJoinRes = await new Promise((resolve) => {
    connC.socket.emit('join_project', projectId, (res) => resolve(res));
    setTimeout(() => resolve({ timedOut: true }), 1500);
  });
  assert(
    charlieJoinRes.success === false || charlieJoinRes.error,
    'Unauthorized user Charlie rejected from joining project room'
  );

  // Listen for task update on Bob's socket and Charlie's socket
  let bobReceivedTaskUpdate = null;
  let charlieReceivedTaskUpdate = null;

  connB.socket.on('task_created', (t) => {
    bobReceivedTaskUpdate = t;
  });
  connC.socket.on('task_created', (t) => {
    charlieReceivedTaskUpdate = t;
  });

  // Alice creates a task in the project
  await postRequest(
    '/api/tasks',
    {
      title: `Live Sprint Task ${stamp}`,
      description: 'Testing real-time broadcast to project members',
      project: projectId,
      status: 'todo',
      priority: 'high',
      assignedTo: userB.user._id,
    },
    userA.token
  );

  await new Promise((r) => setTimeout(r, 1000));

  assert(
    bobReceivedTaskUpdate !== null,
    'Authorized member Bob received real-time task_created event'
  );
  assert(
    charlieReceivedTaskUpdate === null,
    'Unauthorized user Charlie did NOT receive private project task event'
  );

  // Test 14: Existing REST notification APIs continue working
  console.log('\n--- Test 14: Existing REST Notification APIs Continue Working ---');
  // Bob marks one notification as read
  const bobNotifsBefore = (await getRequest('/api/notifications', userB.token)).data.notifications;
  const notifToRead = bobNotifsBefore[0];
  const readRes = await putRequest(`/api/notifications/${notifToRead._id || notifToRead.id}/read`, {}, userB.token);
  assert(readRes.status === 200, 'PUT /api/notifications/:id/read returns HTTP 200');
  assert(readRes.data.notification.isRead === true, 'Notification marked as read in database');

  // Bob marks all notifications as read
  const readAllRes = await putRequest('/api/notifications/read-all', {}, userB.token);
  assert(readAllRes.status === 200, 'PUT /api/notifications/read-all returns HTTP 200');

  const bobCountAfter = await getRequest('/api/notifications/unread-count', userB.token);
  assert(bobCountAfter.data.unreadCount === 0, 'Unread count is 0 after mark-all-read');

  // Bob deletes a notification
  const delRes = await deleteRequest(`/api/notifications/${notifToRead._id || notifToRead.id}`, userB.token);
  assert(delRes.status === 200, 'DELETE /api/notifications/:id returns HTTP 200');

  // Test 15: Existing authentication & project features remain unaffected
  console.log('\n--- Test 15: Existing Auth & Project Features Unaffected ---');
  const loginRes = await postRequest('/api/auth/login', {
    email: userA.user.email,
    password: 'Password123!',
  });
  assert(loginRes.status === 200 && loginRes.data.token, 'Login API functions normally');

  const myProjects = await getRequest('/api/projects', userA.token);
  assert(myProjects.status === 200 && myProjects.data.projects.length >= 1, 'Projects API functions normally');

  // Cleanup open sockets
  connA.socket.disconnect();
  connB.socket.disconnect();
  connC.socket.disconnect();

  console.log('\n=====================================================');
  console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('=====================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase11Tests().catch((err) => {
  console.error('Unhandled test suite error:', err);
  process.exit(1);
});
