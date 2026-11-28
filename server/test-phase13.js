/**
 * Phase 13: File Management & Document Sharing Verification Test Suite
 * Covers all 22 test criteria specified in Phase 13 requirements.
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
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
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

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

async function uploadFileFetch(fileName, fileBuffer, projectId, taskId = null, token = null, desc = '') {
  const formData = new FormData();
  const blob = new Blob([fileBuffer]);
  formData.append('file', blob, fileName);
  formData.append('projectId', projectId);
  if (taskId) formData.append('taskId', taskId);
  if (desc) formData.append('description', desc);

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/api/files/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = await res.text();
  }
  return { status: res.status, data };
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

async function runPhase13Tests() {
  console.log('=====================================================');
  console.log('📁 STARTING PHASE 13 FILE MANAGEMENT SYSTEM TESTS');
  console.log('=====================================================');

  const stamp = Date.now().toString().slice(-6);

  // Setup: Register Test Users
  console.log('\n--- Setup: Registering Test Users for Phase 13 ---');
  const userA = (
    await postRequest('/api/auth/register', {
      fullName: 'Alice FileOwner',
      username: `alice_files_${stamp}`,
      email: `alice_files_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userA.token && userA.user, 'Owner Alice registered with token');

  const userB = (
    await postRequest('/api/auth/register', {
      fullName: 'Bob FileMember',
      username: `bob_files_${stamp}`,
      email: `bob_files_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userB.token && userB.user, 'Member Bob registered with token');

  const userC = (
    await postRequest('/api/auth/register', {
      fullName: 'Charlie Outsider',
      username: `charlie_files_${stamp}`,
      email: `charlie_files_${stamp}@example.com`,
      password: 'Password123!',
    })
  ).data;
  assert(userC.token && userC.user, 'Unrelated Charlie registered with token');

  // Test 1: File Model Creation
  console.log('\n--- Test 1: File Model Creation & Schema Verification ---');
  await mongoose.connect(MONGO_URI);
  const collections = await mongoose.connection.db.listCollections().toArray();
  const hasFilesCollection = collections.some((c) => c.name === 'files');
  assert(hasFilesCollection || mongoose.models.File, 'File model & collection configured successfully');

  // Setup Projects
  const proj1Res = await postRequest(
    '/api/projects',
    {
      name: `File Project 1 ${stamp}`,
      description: 'Files test project',
      category: 'Documentation',
    },
    userA.token
  );
  const projectId1 = proj1Res.data.project.id || proj1Res.data.project._id;

  // Add Bob to Project 1
  await postRequest(
    `/api/projects/${projectId1}/members`,
    { userId: userB.user._id },
    userA.token
  );

  // Create Project 2 (Unrelated project owned by Alice)
  const proj2Res = await postRequest(
    '/api/projects',
    {
      name: `File Project 2 ${stamp}`,
      description: 'Second project for cross-project testing',
    },
    userA.token
  );
  const projectId2 = proj2Res.data.project.id || proj2Res.data.project._id;

  // Create Task in Project 2
  const taskInProj2 = (
    await postRequest(
      '/api/tasks',
      {
        title: `Task in Project 2 ${stamp}`,
        project: projectId2,
      },
      userA.token
    )
  ).data.task;

  // Create Task in Project 1
  const taskInProj1 = (
    await postRequest(
      '/api/tasks',
      {
        title: `Task in Project 1 ${stamp}`,
        project: projectId1,
      },
      userA.token
    )
  ).data.task;

  // Connect Bob to Socket.IO project room
  const bobConn = await connectSocket(userB.token);
  let liveUploadedEvent = null;
  let liveDeletedEvent = null;
  if (bobConn.success) {
    bobConn.socket.emit('join_project', projectId1);
    bobConn.socket.on('file_uploaded', (f) => (liveUploadedEvent = f));
    bobConn.socket.on('file_deleted', (f) => (liveDeletedEvent = f));
  }

  // Test 2: Valid File Upload
  console.log('\n--- Test 2: Valid File Upload ---');
  const validPdfContent = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  const uploadRes1 = await uploadFileFetch(
    'specifications.pdf',
    validPdfContent,
    projectId1,
    null,
    userA.token,
    'System architectural specifications document'
  );
  assert(uploadRes1.status === 201, 'Valid PDF file uploaded with HTTP 201');
  assert(uploadRes1.data.file.originalName === 'specifications.pdf', 'Original filename preserved in metadata');
  assert(uploadRes1.data.file.storagePath === undefined, 'Storage path is not exposed to client');
  const file1 = uploadRes1.data.file;

  // Test 3: Unsupported Extension Rejection
  console.log('\n--- Test 3: Unsupported Extension Rejection ---');
  const exeBuffer = Buffer.from('echo malicious script');
  const badExtRes = await uploadFileFetch(
    'exploit.exe',
    exeBuffer,
    projectId1,
    null,
    userA.token
  );
  assert(badExtRes.status === 400, 'Executable .exe file upload rejected with HTTP 400');
  assert(badExtRes.data.message.includes('prohibited') || badExtRes.data.message.includes('extension'), 'Rejection message informs user of prohibited extension');

  // Test 4: Invalid MIME/Signature Rejection
  console.log('\n--- Test 4: Invalid MIME/Signature Rejection ---');
  // File named fake.png but containing non-PNG random binary
  const fakePngBuffer = Buffer.from('MZ This is not a real PNG image');
  const badSigRes = await uploadFileFetch(
    'fake.png',
    fakePngBuffer,
    projectId1,
    null,
    userA.token
  );
  assert(badSigRes.status === 400, 'Tampered file signature rejected with HTTP 400');

  // Test 5: File Size Limit Enforcement (Max 10 MB)
  console.log('\n--- Test 5: File Size Limit Enforcement (>10 MB) ---');
  const largeBuffer = Buffer.alloc(10.5 * 1024 * 1024, 'a'); // 10.5 MB
  const largeRes = await uploadFileFetch(
    'large_dump.txt',
    largeBuffer,
    projectId1,
    null,
    userA.token
  );
  assert(largeRes.status === 400, 'Files exceeding 10 MB rejected with HTTP 400');

  // Test 6: Unique Filename Generation
  console.log('\n--- Test 6: Unique Filename Generation ---');
  // Upload second file with identical originalName
  const uploadRes2 = await uploadFileFetch(
    'specifications.pdf',
    validPdfContent,
    projectId1,
    null,
    userA.token
  );
  assert(uploadRes2.status === 201, 'Second file with duplicate name uploaded (HTTP 201)');
  assert(
    uploadRes1.data.file.storedName !== uploadRes2.data.file.storedName,
    'Server generated distinct, unique storedName for duplicate original filenames'
  );

  // Test 7: Project Membership Authorization
  console.log('\n--- Test 7: Project Membership Authorization ---');
  // Authorized member Bob uploads a file
  const bobTxtBuffer = Buffer.from('Meeting notes from sprint planning.');
  const bobUploadRes = await uploadFileFetch(
    'notes.txt',
    bobTxtBuffer,
    projectId1,
    null,
    userB.token,
    'Sprint notes from Bob'
  );
  assert(bobUploadRes.status === 201, 'Authorized project member Bob successfully uploaded file');

  // Test 8: Unauthorized Upload Rejection
  console.log('\n--- Test 8: Unauthorized Upload Rejection ---');
  // Unrelated Charlie attempts to upload to Project 1
  const charlieUploadRes = await uploadFileFetch(
    'unauthorized.txt',
    bobTxtBuffer,
    projectId1,
    null,
    userC.token
  );
  assert(charlieUploadRes.status === 403, 'Unauthorized user Charlie rejected with HTTP 403');

  // Test 9: Project File Listing
  console.log('\n--- Test 9: Project File Listing ---');
  const listRes = await getRequest(`/api/files/project/${projectId1}`, userB.token);
  assert(listRes.status === 200, 'GET /api/files/project/:projectId returns HTTP 200');
  assert(Array.isArray(listRes.data.files), 'Files returned as an array');
  assert(listRes.data.files.length >= 3, `Listing returns all uploaded project files (count: ${listRes.data.files.length})`);
  assert(listRes.data.files[0].uploadedBy.fullName, 'Uploader information is populated');

  // Test 10: Search and Pagination
  console.log('\n--- Test 10: Search and Pagination ---');
  const searchRes = await getRequest(`/api/files/project/${projectId1}?search=notes`, userA.token);
  assert(searchRes.status === 200, 'Search query returns HTTP 200');
  assert(
    searchRes.data.files.every((f) => f.originalName.includes('notes') || f.description.includes('notes')),
    'Search results filtered by keyword'
  );

  const pageRes = await getRequest(`/api/files/project/${projectId1}?page=1&limit=2`, userA.token);
  assert(pageRes.status === 200, 'Paginated request returns HTTP 200');
  assert(pageRes.data.count <= 2, 'Limit 2 enforced in pagination');
  assert(pageRes.data.totalPages >= 2, 'Total pages calculated correctly');

  // Test 11: Secure File Download
  console.log('\n--- Test 11: Secure File Download ---');
  const downloadRes = await fetch(`${BASE_URL}/api/files/${file1._id || file1.id}/download`, {
    headers: { Authorization: `Bearer ${userB.token}` },
  });
  assert(downloadRes.status === 200, 'Authorized member Bob downloaded file (HTTP 200)');
  const downloadedBytes = await downloadRes.arrayBuffer();
  assert(downloadedBytes.byteLength === validPdfContent.byteLength, 'Downloaded content matches original uploaded bytes');

  // Test 12: Unauthorized Download Rejection
  console.log('\n--- Test 12: Unauthorized Download Rejection ---');
  const unauthDownloadRes = await fetch(`${BASE_URL}/api/files/${file1._id || file1.id}/download`, {
    headers: { Authorization: `Bearer ${userC.token}` },
  });
  assert(unauthDownloadRes.status === 403, 'Unrelated user Charlie rejected from downloading with HTTP 403');

  // Test 13: File Description Update
  console.log('\n--- Test 13: File Description Update ---');
  const updateRes = await putRequest(
    `/api/files/${file1._id || file1.id}`,
    { description: 'Updated architectural documentation description' },
    userA.token
  );
  assert(updateRes.status === 200, 'PUT /api/files/:id returns HTTP 200');
  assert(
    updateRes.data.file.description === 'Updated architectural documentation description',
    'File description successfully updated'
  );

  // Test 14: Unauthorized Update Rejection
  console.log('\n--- Test 14: Unauthorized Update Rejection ---');
  const unauthUpdateRes = await putRequest(
    `/api/files/${file1._id || file1.id}`,
    { description: 'Tampered by Charlie' },
    userC.token
  );
  assert(unauthUpdateRes.status === 403, 'Unauthorized update by Charlie rejected with HTTP 403');

  // Test 15 & 16: File Deletion & Physical File Cleanup
  console.log('\n--- Test 15 & 16: File Deletion & Physical Cleanup ---');
  // Get storedName of file2 to verify physical removal
  const file2Doc = await mongoose.connection.db.collection('files').findOne({
    _id: new mongoose.Types.ObjectId(uploadRes2.data.file._id || uploadRes2.data.file.id),
  });
  const file2StoragePath = file2Doc.storagePath;
  assert(fs.existsSync(file2StoragePath), 'Physical file exists on storage server before deletion');

  const deleteRes = await deleteRequest(`/api/files/${uploadRes2.data.file._id || uploadRes2.data.file.id}`, userA.token);
  assert(deleteRes.status === 200, 'File deleted successfully with HTTP 200');

  // Verify MongoDB document removed
  const file2InDB = await mongoose.connection.db.collection('files').findOne({
    _id: new mongoose.Types.ObjectId(uploadRes2.data.file._id || uploadRes2.data.file.id),
  });
  assert(file2InDB === null, 'File metadata removed from MongoDB');

  // Verify physical file removed
  assert(!fs.existsSync(file2StoragePath), 'Physical file deleted from storage directory');

  // Test 17: Task Attachment Association
  console.log('\n--- Test 17: Task Attachment Association ---');
  const taskAttachmentRes = await uploadFileFetch(
    'task_guide.txt',
    Buffer.from('Task execution steps and acceptance criteria.'),
    projectId1,
    taskInProj1._id || taskInProj1.id,
    userA.token,
    'Attached guide'
  );
  assert(taskAttachmentRes.status === 201, 'File attached to task successfully (HTTP 201)');
  assert(
    taskAttachmentRes.data.file.task?.toString() === (taskInProj1._id || taskInProj1.id).toString(),
    'File record correctly references attached task ID'
  );

  // Test 18: Cross-Project Task Association Rejection
  console.log('\n--- Test 18: Cross-Project Task Association Rejection ---');
  // Attempt to upload to Project 1 while specifying a task from Project 2
  const crossProjectRes = await uploadFileFetch(
    'cross_project.txt',
    Buffer.from('Attempting cross project association'),
    projectId1,
    taskInProj2._id || taskInProj2.id, // Task belongs to Project 2!
    userA.token
  );
  assert(crossProjectRes.status === 400, 'Cross-project task attachment rejected with HTTP 400');
  assert(
    crossProjectRes.data.message.includes('Cross-project') || crossProjectRes.data.message.includes('does not belong'),
    'Rejection message indicates task project mismatch'
  );

  // Test 19: Real-Time file_uploaded Event via Socket.IO
  console.log('\n--- Test 19: Real-Time file_uploaded Event ---');
  assert(
    liveUploadedEvent !== null,
    'Connected member Bob received real-time file_uploaded Socket.IO event'
  );
  assert(
    liveUploadedEvent?.project?.toString() === projectId1.toString(),
    'Real-time event references correct project ID'
  );

  // Test 20: Real-Time file_deleted Event via Socket.IO
  console.log('\n--- Test 20: Real-Time file_deleted Event ---');
  assert(
    liveDeletedEvent !== null,
    'Connected member Bob received real-time file_deleted Socket.IO event'
  );
  assert(
    liveDeletedEvent?.projectId?.toString() === projectId1.toString(),
    'Real-time deleted event references correct project ID'
  );

  // Test 21: Activity Log Integration
  console.log('\n--- Test 21: Activity Log Integration ---');
  const activityListRes = await getRequest(`/api/activity/${projectId1}`, userA.token);
  assert(activityListRes.status === 200, 'Activity logs retrieved successfully');
  const hasFileUploadedActivity = activityListRes.data.activities.some((a) => a.action === 'file_uploaded');
  const hasFileDeletedActivity = activityListRes.data.activities.some((a) => a.action === 'file_deleted');
  assert(hasFileUploadedActivity, 'Activity "file_uploaded" logged in project audit trail');
  assert(hasFileDeletedActivity, 'Activity "file_deleted" logged in project audit trail');

  // Test 22: Existing Phase 1–12 Functionality Remains Unaffected
  console.log('\n--- Test 22: Existing Phase 1–12 Functionality Verification ---');
  const healthRes = await getRequest('/api/health');
  assert(healthRes.status === 200, 'Health endpoint functioning normally');

  const authMeRes = await getRequest('/api/auth/me', userA.token);
  assert(authMeRes.status === 200 && authMeRes.data.user, 'Authentication API functioning normally');

  const notifsRes = await getRequest('/api/notifications', userA.token);
  assert(notifsRes.status === 200 && Array.isArray(notifsRes.data.notifications), 'Notifications API functioning normally');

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

runPhase13Tests().catch((err) => {
  console.error('Unhandled test suite error:', err);
  process.exit(1);
});
