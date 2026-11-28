/**
 * Automated Test Suite for Phase 14: Advanced Search & Global Search System
 * CodeAlpha Project Management Tool
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'http://127.0.0.1:5000/api';

// Helper for HTTP requests
function request(method, endpoint, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`);
    const reqOptions = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: { ...headers },
    };

    let payload = null;
    if (body && typeof body === 'object' && !(body instanceof Buffer)) {
      payload = JSON.stringify(body);
      reqOptions.headers['Content-Type'] = 'application/json';
      reqOptions.headers['Content-Length'] = Buffer.byteLength(payload);
    } else if (Buffer.isBuffer(body)) {
      payload = body;
    }

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          json = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, data: json });
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// Multipart helper for file uploads
async function uploadMultipart(endpoint, token, fields, fileInfo) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const crlf = '\r\n';
  const parts = [];

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined && val !== null) {
      parts.push(
        Buffer.from(
          `--${boundary}${crlf}Content-Disposition: form-data; name="${key}"${crlf}${crlf}${val}${crlf}`
        )
      );
    }
  }

  if (fileInfo) {
    const header = `--${boundary}${crlf}Content-Disposition: form-data; name="${fileInfo.fieldname}"; filename="${fileInfo.filename}"${crlf}Content-Type: ${fileInfo.contentType}${crlf}${crlf}`;
    parts.push(Buffer.from(header));
    parts.push(fileInfo.buffer);
    parts.push(Buffer.from(crlf));
  }

  parts.push(Buffer.from(`--${boundary}--${crlf}`));
  const body = Buffer.concat(parts);

  return request(
    'POST',
    endpoint,
    {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body.length,
    },
    body
  );
}

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passCount++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failCount++;
  }
}

async function runTests() {
  console.log('=====================================================');
  console.log('🔍 STARTING PHASE 14 ADVANCED SEARCH SYSTEM TESTS');
  console.log('=====================================================\n');

  const timestamp = Date.now();
  const aliceEmail = `alice.search.${timestamp}@example.com`;
  const bobEmail = `bob.search.${timestamp}@example.com`;
  const charlieEmail = `charlie.search.${timestamp}@example.com`;

  let tokenAlice = null;
  let userAlice = null;
  let tokenBob = null;
  let userBob = null;
  let tokenCharlie = null;
  let userCharlie = null;

  let projectAlpha = null;
  let taskAlpha1 = null;
  let taskAlpha2 = null;
  let commentAlpha = null;
  let fileAlpha = null;

  let projectCharlie = null;
  let taskCharlie = null;

  try {
    // ----------------------------------------------------
    // Setup: Register Test Users
    // ----------------------------------------------------
    console.log('--- Setup: Registering Test Users for Phase 14 ---');
    const resA = await request('POST', '/auth/register', {}, {
      fullName: 'Alice Searcher',
      username: `alice_search_${timestamp}`,
      email: aliceEmail,
      password: 'Password123!',
      department: 'Engineering',
    });
    assert(resA.status === 201 && resA.data.token, 'Owner Alice registered with token');
    tokenAlice = resA.data.token;
    userAlice = resA.data.user;

    const resB = await request('POST', '/auth/register', {}, {
      fullName: 'Bob Collaborator',
      username: `bob_collab_${timestamp}`,
      email: bobEmail,
      password: 'Password123!',
      department: 'Product Design',
    });
    assert(resB.status === 201 && resB.data.token, 'Member Bob registered with token');
    tokenBob = resB.data.token;
    userBob = resB.data.user;

    const resC = await request('POST', '/auth/register', {}, {
      fullName: 'Charlie Outsider',
      username: `charlie_out_${timestamp}`,
      email: charlieEmail,
      password: 'Password123!',
      department: 'Finance',
    });
    assert(resC.status === 201 && resC.data.token, 'External Charlie registered with token');
    tokenCharlie = resC.data.token;
    userCharlie = resC.data.user;

    // ----------------------------------------------------
    // Setup: Create Project Alpha & Add Bob as Member
    // ----------------------------------------------------
    const resProjA = await request('POST', '/projects', { Authorization: `Bearer ${tokenAlice}` }, {
      name: `Alpha Architecture Matrix ${timestamp}`,
      description: 'Core platform sprint planning and cloud architecture deployment.',
      category: 'Cloud Engineering',
      priority: 'high',
    });
    assert(resProjA.status === 201 && resProjA.data.project, 'Project Alpha created by Alice');
    projectAlpha = resProjA.data.project;

    // Add Bob to Project Alpha
    const resAddBob = await request(
      'POST',
      `/projects/${projectAlpha._id}/members`,
      { Authorization: `Bearer ${tokenAlice}` },
      { userId: userBob._id }
    );
    assert(resAddBob.status === 200, 'Bob added to Project Alpha members');

    // ----------------------------------------------------
    // Setup: Create Tasks, Comment, and File in Project Alpha
    // ----------------------------------------------------
    const resTask1 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Implement Real-time Synchronization ${timestamp}`,
      description: 'WebSocket event broadcasting for live UI updates across clients.',
      project: projectAlpha._id,
      assignedTo: userBob._id,
      priority: 'high',
      tags: ['backend', 'websockets', 'sync'],
    });
    assert(resTask1.status === 201 && resTask1.data.task, 'Task 1 created in Project Alpha');
    taskAlpha1 = resTask1.data.task;

    const resTask2 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Optimize Database Indexing Engine ${timestamp}`,
      description: 'Add compound indexes to MongoDB collections for low latency queries.',
      project: projectAlpha._id,
      assignedTo: userAlice._id,
      priority: 'medium',
      tags: ['database', 'performance'],
    });
    assert(resTask2.status === 201 && resTask2.data.task, 'Task 2 created in Project Alpha');
    taskAlpha2 = resTask2.data.task;

    // Add Comment on Task 1 by Bob
    const resComment = await request(
      'POST',
      `/tasks/${taskAlpha1._id}/comments`,
      { Authorization: `Bearer ${tokenBob}` },
      { content: `Broadcasting payload validation tested successfully on socket channels.` }
    );
    assert(resComment.status === 201 && resComment.data.comment, 'Comment added by Bob on Task 1');
    commentAlpha = resComment.data.comment;

    // Upload File to Project Alpha
    const pdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const resFile = await uploadMultipart(
      '/files/upload',
      tokenAlice,
      {
        projectId: projectAlpha._id,
        taskId: taskAlpha1._id,
        description: 'System architectural blueprint and schema documentation.',
      },
      {
        fieldname: 'file',
        filename: 'system-blueprint.pdf',
        contentType: 'application/pdf',
        buffer: pdfBuffer,
      }
    );
    assert(resFile.status === 201 && resFile.data.file, 'Document uploaded to Project Alpha');
    fileAlpha = resFile.data.file;

    // ----------------------------------------------------
    // Setup: Charlie creates private project and tasks
    // ----------------------------------------------------
    const resProjC = await request('POST', '/projects', { Authorization: `Bearer ${tokenCharlie}` }, {
      name: `Charlie Confidential Workspace ${timestamp}`,
      description: 'Private financial audit records and secret reports.',
    });
    assert(resProjC.status === 201 && resProjC.data.project, 'Charlie created private project');
    projectCharlie = resProjC.data.project;

    const resTaskC = await request('POST', '/tasks', { Authorization: `Bearer ${tokenCharlie}` }, {
      title: `Charlie Secret Audit Task ${timestamp}`,
      description: 'Restricted audit trail analysis.',
      project: projectCharlie._id,
    });
    assert(resTaskC.status === 201 && resTaskC.data.task, 'Charlie created private task');
    taskCharlie = resTaskC.data.task;

    console.log('\n--- Test 1: Search API Authentication ---');
    const resAuthFail = await request('GET', '/search?q=Alpha');
    assert(resAuthFail.status === 401, 'Unauthenticated search request rejected with HTTP 401');

    console.log('\n--- Test 2: Empty Query Rejection ---');
    const resEmptyNoQ = await request('GET', '/search', { Authorization: `Bearer ${tokenAlice}` });
    assert(resEmptyNoQ.status === 400, 'Search without "q" query parameter rejected with HTTP 400');

    const resEmptyStr = await request('GET', '/search?q=', { Authorization: `Bearer ${tokenAlice}` });
    assert(resEmptyStr.status === 400, 'Empty string search query rejected with HTTP 400');

    const resWhitespace = await request('GET', '/search?q=%20%20%20', { Authorization: `Bearer ${tokenAlice}` });
    assert(resWhitespace.status === 400, 'Whitespace-only search query rejected with HTTP 400');

    console.log('\n--- Test 3: Project Search ---');
    const resProjSearch = await request(
      'GET',
      `/search?q=Architecture%20Matrix`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resProjSearch.status === 200, 'Search for project returns HTTP 200');
    assert(
      Array.isArray(resProjSearch.data.results?.projects) &&
        resProjSearch.data.results.projects.some((p) => p._id === projectAlpha._id),
      'Project Alpha found in search results.projects'
    );
    assert(
      resProjSearch.data.counts?.projects >= 1,
      'Project search count correctly reported'
    );

    console.log('\n--- Test 4: Task Search ---');
    const resTaskSearch = await request(
      'GET',
      `/search?q=Synchronization`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resTaskSearch.status === 200, 'Search for task returns HTTP 200');
    assert(
      Array.isArray(resTaskSearch.data.results?.tasks) &&
        resTaskSearch.data.results.tasks.some((t) => t._id === taskAlpha1._id),
      'Task 1 found in search results.tasks'
    );

    console.log('\n--- Test 5: User / Team Search ---');
    const resUserSearch = await request(
      'GET',
      `/search?q=Collaborator`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resUserSearch.status === 200, 'Search for user returns HTTP 200');
    assert(
      Array.isArray(resUserSearch.data.results?.users) &&
        resUserSearch.data.results.users.some((u) => u._id === userBob._id),
      'Project member Bob found in search results.users'
    );

    console.log('\n--- Test 6: Comment Search ---');
    const resCommentSearch = await request(
      'GET',
      `/search?q=payload%20validation`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resCommentSearch.status === 200, 'Search for comment returns HTTP 200');
    assert(
      Array.isArray(resCommentSearch.data.results?.comments) &&
        resCommentSearch.data.results.comments.some((c) => c._id === commentAlpha._id),
      'Bob comment found in search results.comments'
    );

    console.log('\n--- Test 7: File Search ---');
    const resFileSearch = await request(
      'GET',
      `/search?q=blueprint`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resFileSearch.status === 200, 'Search for file returns HTTP 200');
    assert(
      Array.isArray(resFileSearch.data.results?.files) &&
        resFileSearch.data.results.files.some((f) => f._id === fileAlpha._id),
      'Uploaded blueprint file found in search results.files'
    );

    console.log('\n--- Test 8: Activity Search ---');
    const resActivitySearch = await request(
      'GET',
      `/search?q=uploaded`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resActivitySearch.status === 200, 'Search for activity returns HTTP 200');
    assert(
      Array.isArray(resActivitySearch.data.results?.activities),
      'Activity history returned as array in search results.activities'
    );

    console.log('\n--- Test 9: Case-Insensitive Matching ---');
    const resCaseInsensitive = await request(
      'GET',
      `/search?q=sYnChRoNiZaTiOn`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resCaseInsensitive.status === 200, 'Case-insensitive search returns HTTP 200');
    assert(
      resCaseInsensitive.data.results?.tasks?.some((t) => t._id === taskAlpha1._id),
      'Task matched successfully regardless of uppercase/lowercase mixing'
    );

    console.log('\n--- Test 10: Partial Keyword Matching ---');
    const resPartial = await request(
      'GET',
      `/search?q=bluepr`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resPartial.status === 200, 'Partial keyword search returns HTTP 200');
    assert(
      resPartial.data.results?.files?.some((f) => f._id === fileAlpha._id),
      'File matched successfully on partial keyword "bluepr"'
    );

    console.log('\n--- Test 11: Entity Type Filtering ---');
    const resFilterTasks = await request(
      'GET',
      `/search?q=${timestamp}&type=tasks`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resFilterTasks.status === 200, 'Type=tasks search returns HTTP 200');
    assert(resFilterTasks.data.results.tasks.length > 0, 'Tasks returned in specific entity search');
    assert(resFilterTasks.data.results.projects.length === 0, 'Projects excluded when type=tasks');
    assert(resFilterTasks.data.results.users.length === 0, 'Users excluded when type=tasks');
    assert(resFilterTasks.data.results.comments.length === 0, 'Comments excluded when type=tasks');
    assert(resFilterTasks.data.items?.length > 0, 'Flat items list provided for entity type filtering');

    console.log('\n--- Test 12: Project Filtering ---');
    const resFilterProj = await request(
      'GET',
      `/search?q=Synchronization&projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resFilterProj.status === 200, 'Project-filtered search returns HTTP 200');
    assert(
      resFilterProj.data.results?.tasks?.some((t) => t._id === taskAlpha1._id),
      'Task located in targeted project'
    );

    console.log('\n--- Test 13: Pagination ---');
    const resPage1 = await request(
      'GET',
      `/search?q=${timestamp}&type=tasks&page=1&limit=1`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resPage1.status === 200, 'Page 1 search request returns HTTP 200');
    assert(resPage1.data.items?.length === 1, 'Limit 1 enforced on page 1');
    assert(resPage1.data.pagination?.page === 1, 'Page 1 reflected in pagination metadata');
    assert(resPage1.data.pagination?.totalPages >= 2, 'Total pages calculated correctly');

    const resPage2 = await request(
      'GET',
      `/search?q=${timestamp}&type=tasks&page=2&limit=1`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resPage2.status === 200, 'Page 2 search request returns HTTP 200');
    assert(resPage2.data.items?.length === 1, 'Limit 1 enforced on page 2');
    assert(resPage2.data.pagination?.page === 2, 'Page 2 reflected in pagination metadata');
    assert(
      resPage1.data.items[0]._id !== resPage2.data.items[0]._id,
      'Page 1 and Page 2 contain distinct tasks'
    );

    console.log('\n--- Test 14: Search Result Limits ---');
    const resLimit = await request(
      'GET',
      `/search?q=${timestamp}&limit=1`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resLimit.status === 200, 'Limited global search returns HTTP 200');
    assert(
      resLimit.data.results?.projects?.length <= 1,
      'Project count does not exceed limit=1'
    );
    assert(
      resLimit.data.results?.tasks?.length <= 1,
      'Task count does not exceed limit=1'
    );

    console.log('\n--- Test 15: Unauthorized Project Exclusion ---');
    const resCharlieProj = await request(
      'GET',
      `/search?q=Architecture%20Matrix`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieProj.status === 200, 'Charlie search query succeeds');
    assert(
      !resCharlieProj.data.results?.projects?.some((p) => p._id === projectAlpha._id),
      'Unauthorized user Charlie CANNOT see Alice private Project Alpha'
    );

    console.log('\n--- Test 16: Unauthorized Task Exclusion ---');
    const resCharlieTask = await request(
      'GET',
      `/search?q=Synchronization`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieTask.status === 200, 'Charlie search query succeeds');
    assert(
      !resCharlieTask.data.results?.tasks?.some((t) => t._id === taskAlpha1._id),
      'Unauthorized user Charlie CANNOT see Alice/Bob private tasks'
    );

    console.log('\n--- Test 17: Unauthorized File Exclusion ---');
    const resCharlieFile = await request(
      'GET',
      `/search?q=blueprint`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieFile.status === 200, 'Charlie search query succeeds');
    assert(
      !resCharlieFile.data.results?.files?.some((f) => f._id === fileAlpha._id),
      'Unauthorized user Charlie CANNOT see Alice/Bob private documents'
    );

    console.log('\n--- Test 18: Unauthorized Activity Exclusion ---');
    const resCharlieActivity = await request(
      'GET',
      `/search?q=blueprint`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieActivity.status === 200, 'Charlie search query succeeds');
    assert(
      !resCharlieActivity.data.results?.activities?.some(
        (a) => a.project?._id === projectAlpha._id
      ),
      'Unauthorized user Charlie CANNOT see Alice/Bob private activity history'
    );

    console.log('\n--- Test 19: Invalid ObjectId Rejection ---');
    const resInvalidId = await request(
      'GET',
      `/search?q=test&projectId=not-a-valid-object-id`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resInvalidId.status === 400, 'Invalid projectId format rejected with HTTP 400');
    assert(
      resInvalidId.data.message?.toLowerCase().includes('invalid project id'),
      'Informative error message for invalid project ID format'
    );

    console.log('\n--- Test 20: NoSQL Injection Protection ---');
    const resInjection = await request(
      'GET',
      `/search?q=%5B%5C%2B%3F%2A%24%5E%28%29%5D`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(
      resInjection.status === 200,
      'Complex regex/NoSQL injection string safely escaped without server crash'
    );

    console.log('\n--- Test 21: Internal Storage Path Redaction ---');
    const resFilePathCheck = await request(
      'GET',
      `/search?q=blueprint`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    const matchedFile = resFilePathCheck.data.results?.files?.find((f) => f._id === fileAlpha._id);
    assert(matchedFile, 'File record found in results');
    assert(
      matchedFile.storagePath === undefined,
      'Internal storagePath is completely redacted from search results'
    );

    console.log('\n--- Test 22: Existing Phase 1–13 Functionality Verification ---');
    const resHealth = await request('GET', '/health');
    assert(resHealth.status === 200 && resHealth.data.status === 'healthy', 'Health check working');

    const resMe = await request('GET', '/auth/me', { Authorization: `Bearer ${tokenAlice}` });
    assert(resMe.status === 200 && resMe.data.user.email === aliceEmail, 'Auth /auth/me working');

    const resNotif = await request('GET', '/notifications', { Authorization: `Bearer ${tokenAlice}` });
    assert(resNotif.status === 200, 'Notifications system functioning normally');

    console.log('\n=====================================================');
    console.log(`📊 TEST SUMMARY: ${passCount} PASSED | ${failCount} FAILED`);
    console.log('=====================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runTests();
