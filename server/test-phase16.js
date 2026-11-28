/**
 * Automated Test Suite for Phase 16: Calendar, Timeline & Project Scheduling System
 * CodeAlpha Project Management Tool
 */

import http from 'http';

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
    if (body && typeof body === 'object') {
      payload = JSON.stringify(body);
      reqOptions.headers['Content-Type'] = 'application/json';
      reqOptions.headers['Content-Length'] = Buffer.byteLength(payload);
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
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
        });
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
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
  console.log('📅 STARTING PHASE 16 CALENDAR & SCHEDULING TESTS');
  console.log('=====================================================\n');

  const timestamp = Date.now();
  const aliceEmail = `alice.cal.${timestamp}@example.com`;
  const bobEmail = `bob.cal.${timestamp}@example.com`;
  const charlieEmail = `charlie.cal.${timestamp}@example.com`;
  const dianaEmail = `diana.cal.${timestamp}@example.com`;

  let tokenAlice = null;
  let userAlice = null;
  let tokenBob = null;
  let userBob = null;
  let tokenCharlie = null;
  let userCharlie = null;
  let tokenDiana = null;
  let userDiana = null;

  let projectAlpha = null;
  let taskAlpha1 = null;
  let taskAlpha2 = null;
  let milestoneAlpha = null;

  let projectCharlie = null;
  let taskCharlie = null;

  try {
    // ----------------------------------------------------
    // Setup: Register Test Users
    // ----------------------------------------------------
    console.log('--- Setup: Registering Test Users for Phase 16 ---');
    const resA = await request('POST', '/auth/register', {}, {
      fullName: 'Alice Scheduler',
      username: `alice_cal_${timestamp}`,
      email: aliceEmail,
      password: 'Password123!',
      department: 'Engineering',
    });
    assert(resA.status === 201 && resA.data.token, 'Owner Alice registered with token');
    tokenAlice = resA.data.token;
    userAlice = resA.data.user;

    const resB = await request('POST', '/auth/register', {}, {
      fullName: 'Bob Developer',
      username: `bob_cal_${timestamp}`,
      email: bobEmail,
      password: 'Password123!',
      department: 'Frontend',
    });
    assert(resB.status === 201 && resB.data.token, 'Member Bob registered with token');
    tokenBob = resB.data.token;
    userBob = resB.data.user;

    const resC = await request('POST', '/auth/register', {}, {
      fullName: 'Charlie External',
      username: `charlie_cal_${timestamp}`,
      email: charlieEmail,
      password: 'Password123!',
      department: 'Marketing',
    });
    assert(resC.status === 201 && resC.data.token, 'External Charlie registered with token');
    tokenCharlie = resC.data.token;
    userCharlie = resC.data.user;

    const resD = await request('POST', '/auth/register', {}, {
      fullName: 'Diana Empty',
      username: `diana_cal_${timestamp}`,
      email: dianaEmail,
      password: 'Password123!',
      department: 'HR',
    });
    assert(resD.status === 201 && resD.data.token, 'Empty Diana registered with token');
    tokenDiana = resD.data.token;
    userDiana = resD.data.user;

    // ----------------------------------------------------
    // Setup: Project Alpha, Member Bob, and Tasks
    // ----------------------------------------------------
    const resProjA = await request('POST', '/projects', { Authorization: `Bearer ${tokenAlice}` }, {
      name: `Alpha Scheduling & Release Platform ${timestamp}`,
      description: 'Project timeline, sprint scheduling, and milestone deliverables.',
      status: 'active',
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

    // Create Task 1 assigned to Bob
    const targetDue1 = new Date();
    targetDue1.setDate(targetDue1.getDate() + 5);
    const targetStart1 = new Date();
    targetStart1.setDate(targetStart1.getDate() + 1);

    const resT1 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Sprint Planning & Architecture Review ${timestamp}`,
      description: 'Review milestone specifications and system timeline.',
      project: projectAlpha._id,
      assignedTo: userBob._id,
      priority: 'high',
      dueDate: targetDue1.toISOString(),
      startDate: targetStart1.toISOString(),
    });
    assert(resT1.status === 201 && resT1.data.task, 'Task 1 created in Project Alpha');
    taskAlpha1 = resT1.data.task;

    // Create Task 2 assigned to Alice
    const targetDue2 = new Date();
    targetDue2.setDate(targetDue2.getDate() + 10);
    const resT2 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Database Index Verification ${timestamp}`,
      description: 'Verify compound indexes on milestone collections.',
      project: projectAlpha._id,
      assignedTo: userAlice._id,
      priority: 'medium',
      dueDate: targetDue2.toISOString(),
    });
    assert(resT2.status === 201 && resT2.data.task, 'Task 2 created in Project Alpha');
    taskAlpha2 = resT2.data.task;

    // ----------------------------------------------------
    // Setup: Charlie creates private project & task
    // ----------------------------------------------------
    const resProjC = await request('POST', '/projects', { Authorization: `Bearer ${tokenCharlie}` }, {
      name: `Charlie Confidential Workspace ${timestamp}`,
      description: 'Private tasks and milestones.',
      status: 'active',
    });
    assert(resProjC.status === 201 && resProjC.data.project, 'Charlie created private project');
    projectCharlie = resProjC.data.project;

    const resTC = await request('POST', '/tasks', { Authorization: `Bearer ${tokenCharlie}` }, {
      title: `Charlie Secret Audit Task ${timestamp}`,
      project: projectCharlie._id,
      dueDate: targetDue1.toISOString(),
    });
    assert(resTC.status === 201 && resTC.data.task, 'Charlie created private task');
    taskCharlie = resTC.data.task;

    // ----------------------------------------------------
    // Test 1: Calendar Endpoint Authentication
    // ----------------------------------------------------
    console.log('\n--- Test 1: Calendar Endpoint Authentication ---');
    const resUnauthEvents = await request('GET', '/calendar/events');
    assert(resUnauthEvents.status === 401, 'Calendar events rejected without token (HTTP 401)');

    const resUnauthTasks = await request('GET', '/calendar/tasks');
    assert(resUnauthTasks.status === 401, 'Calendar tasks rejected without token (HTTP 401)');

    const resUnauthMilestones = await request('GET', '/calendar/milestones');
    assert(resUnauthMilestones.status === 401, 'Milestones rejected without token (HTTP 401)');

    const resUnauthSchedule = await request('PATCH', `/calendar/tasks/${taskAlpha1._id}/schedule`, {}, {
      dueDate: new Date().toISOString(),
    });
    assert(resUnauthSchedule.status === 401, 'Schedule update rejected without token (HTTP 401)');

    // ----------------------------------------------------
    // Test 2: Calendar Event Retrieval
    // ----------------------------------------------------
    console.log('\n--- Test 2: Calendar Event Retrieval ---');
    const resEvents = await request('GET', '/calendar/events', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resEvents.status === 200, 'GET /api/calendar/events returns HTTP 200');
    assert(Array.isArray(resEvents.data.events), 'Events returned as an array');
    const hasT1 = resEvents.data.events.some((e) => e._id === taskAlpha1._id);
    const hasT2 = resEvents.data.events.some((e) => e._id === taskAlpha2._id);
    assert(hasT1 && hasT2, 'Both scheduled tasks retrieved in calendar events');
    const sampleEvent = resEvents.data.events.find((e) => e._id === taskAlpha1._id);
    assert(sampleEvent.type === 'task', 'Event type correctly identified as "task"');
    assert(sampleEvent.dueDate && sampleEvent.date, 'Event contains dueDate and date fields');

    // ----------------------------------------------------
    // Test 3: Monthly and Weekly Date Filtering
    // ----------------------------------------------------
    console.log('\n--- Test 3: Monthly and Weekly Date Filtering ---');
    const startRange = new Date();
    startRange.setDate(startRange.getDate() - 1);
    const endRange = new Date();
    endRange.setDate(endRange.getDate() + 7);

    const resDateFilter = await request(
      'GET',
      `/calendar/events?startDate=${startRange.toISOString()}&endDate=${endRange.toISOString()}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resDateFilter.status === 200, 'Date filtered calendar query returns HTTP 200');
    assert(
      resDateFilter.data.events.some((e) => e._id === taskAlpha1._id),
      'Task 1 (due in 5 days) matches current week filter range'
    );

    // Empty date filter range in the distant past
    const resPastFilter = await request(
      'GET',
      '/calendar/events?startDate=2021-01-01&endDate=2021-01-07',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resPastFilter.status === 200, 'Past date range returns HTTP 200');
    assert(resPastFilter.data.events.length === 0, 'No events returned for past date range');

    // ----------------------------------------------------
    // Test 4: Project Filtering
    // ----------------------------------------------------
    console.log('\n--- Test 4: Project Filtering ---');
    const resProjFilter = await request(
      'GET',
      `/calendar/events?projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resProjFilter.status === 200, 'Project-scoped calendar query returns HTTP 200');
    assert(
      resProjFilter.data.events.every((e) => (e.project?._id || e.project) === projectAlpha._id),
      'All returned events belong strictly to Project Alpha'
    );

    // ----------------------------------------------------
    // Test 5: Assigned-Member Filtering
    // ----------------------------------------------------
    console.log('\n--- Test 5: Assigned-Member Filtering ---');
    const resBobEvents = await request(
      'GET',
      `/calendar/events?assignedTo=${userBob._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resBobEvents.status === 200, 'Filter by assignedTo userId returns HTTP 200');
    assert(
      resBobEvents.data.events.some((e) => e._id === taskAlpha1._id),
      'Task 1 assigned to Bob returned'
    );
    assert(
      !resBobEvents.data.events.some((e) => e._id === taskAlpha2._id),
      'Task 2 assigned to Alice excluded when filtering for Bob'
    );

    const resMeEvents = await request('GET', '/calendar/events?assignedTo=me', {
      Authorization: `Bearer ${tokenBob}`,
    });
    assert(resMeEvents.status === 200, 'Filter by assignedTo=me returns HTTP 200');
    assert(
      resMeEvents.data.events.some((e) => e._id === taskAlpha1._id),
      'Bob receives tasks assigned to him via assignedTo=me'
    );

    // ----------------------------------------------------
    // Test 6: Task Schedule Updates
    // ----------------------------------------------------
    console.log('\n--- Test 6: Task Schedule Updates ---');
    const newStart = new Date();
    newStart.setDate(newStart.getDate() + 2);
    const newDue = new Date();
    newDue.setDate(newDue.getDate() + 8);

    const resSchedule = await request(
      'PATCH',
      `/calendar/tasks/${taskAlpha1._id}/schedule`,
      { Authorization: `Bearer ${tokenAlice}` },
      {
        startDate: newStart.toISOString(),
        dueDate: newDue.toISOString(),
      }
    );
    assert(resSchedule.status === 200, 'PATCH /api/calendar/tasks/:id/schedule returns HTTP 200');
    assert(
      resSchedule.data.task?.startDate && resSchedule.data.task?.dueDate,
      'Updated task contains persisted startDate and dueDate'
    );

    // ----------------------------------------------------
    // Test 7: Invalid Date Rejection
    // ----------------------------------------------------
    console.log('\n--- Test 7: Invalid Date Rejection ---');
    const resBadDate = await request(
      'PATCH',
      `/calendar/tasks/${taskAlpha1._id}/schedule`,
      { Authorization: `Bearer ${tokenAlice}` },
      { dueDate: 'not-a-valid-date-string' }
    );
    assert(resBadDate.status === 400, 'Invalid date string rejected with HTTP 400');

    // ----------------------------------------------------
    // Test 8: Start Date and Due Date Validation
    // ----------------------------------------------------
    console.log('\n--- Test 8: Start Date and Due Date Validation ---');
    const invalidStart = new Date();
    invalidStart.setDate(invalidStart.getDate() + 10);
    const invalidDue = new Date();
    invalidDue.setDate(invalidDue.getDate() + 2); // Due date is before start date

    const resInvalidOrder = await request(
      'PATCH',
      `/calendar/tasks/${taskAlpha1._id}/schedule`,
      { Authorization: `Bearer ${tokenAlice}` },
      {
        startDate: invalidStart.toISOString(),
        dueDate: invalidDue.toISOString(),
      }
    );
    assert(
      resInvalidOrder.status === 400,
      'startDate > dueDate rejected with HTTP 400 ("Start date cannot exceed due date")'
    );

    // ----------------------------------------------------
    // Test 9: Unauthorized Project Isolation
    // ----------------------------------------------------
    console.log('\n--- Test 9: Unauthorized Project Isolation ---');
    const resCharlieHijack = await request(
      'PATCH',
      `/calendar/tasks/${taskAlpha1._id}/schedule`,
      { Authorization: `Bearer ${tokenCharlie}` },
      { dueDate: new Date().toISOString() }
    );
    assert(resCharlieHijack.status === 403, 'Unauthorized Charlie cannot reschedule Alice task (HTTP 403)');

    const resCharlieScoped = await request(
      'GET',
      `/calendar/events?projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieScoped.status === 403, 'Unauthorized Charlie cannot access Project Alpha calendar (HTTP 403)');

    const resCharlieAll = await request('GET', '/calendar/events', {
      Authorization: `Bearer ${tokenCharlie}`,
    });
    assert(
      !resCharlieAll.data.events.some((e) => e._id === taskAlpha1._id),
      'Charlie general calendar query strictly excludes Alice/Bob tasks'
    );

    // ----------------------------------------------------
    // Test 10: Milestone Creation
    // ----------------------------------------------------
    console.log('\n--- Test 10: Milestone Creation ---');
    const milestoneDue = new Date();
    milestoneDue.setDate(milestoneDue.getDate() + 20);

    const resCreateMilestone = await request(
      'POST',
      '/calendar/milestones',
      { Authorization: `Bearer ${tokenAlice}` },
      {
        title: `Beta Release Milestone ${timestamp}`,
        description: 'Deliver core sprint features and testing checklist.',
        project: projectAlpha._id,
        dueDate: milestoneDue.toISOString(),
        color: '#8b5cf6',
      }
    );
    assert(resCreateMilestone.status === 201, 'POST /api/calendar/milestones returns HTTP 201 Created');
    assert(resCreateMilestone.data.milestone?._id, 'Milestone object contains generated _id');
    milestoneAlpha = resCreateMilestone.data.milestone;

    // Verify milestone retrieved in calendar events
    const resEventsWithMilestone = await request('GET', '/calendar/events', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    const foundMilestone = resEventsWithMilestone.data.events.find(
      (e) => e._id === milestoneAlpha._id
    );
    assert(foundMilestone, 'Created milestone appears in calendar events list');
    assert(foundMilestone.type === 'milestone', 'Milestone event has type="milestone"');

    // ----------------------------------------------------
    // Test 11: Milestone Updates
    // ----------------------------------------------------
    console.log('\n--- Test 11: Milestone Updates ---');
    const resUpdateMilestone = await request(
      'PUT',
      `/calendar/milestones/${milestoneAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` },
      {
        title: `Beta Release 1.0 (Final) ${timestamp}`,
        status: 'completed',
      }
    );
    assert(resUpdateMilestone.status === 200, 'PUT /api/calendar/milestones/:id returns HTTP 200');
    assert(
      resUpdateMilestone.data.milestone?.status === 'completed',
      'Milestone status successfully updated to "completed"'
    );

    // ----------------------------------------------------
    // Test 12: Milestone Deletion
    // ----------------------------------------------------
    console.log('\n--- Test 12: Milestone Deletion ---');
    const resCharlieDelete = await request(
      'DELETE',
      `/calendar/milestones/${milestoneAlpha._id}`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(resCharlieDelete.status === 403, 'Unauthorized Charlie cannot delete Alice milestone (HTTP 403)');

    const resDeleteMilestone = await request(
      'DELETE',
      `/calendar/milestones/${milestoneAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resDeleteMilestone.status === 200, 'DELETE /api/calendar/milestones/:id returns HTTP 200');

    const resCheckMilestones = await request(
      'GET',
      `/calendar/milestones?projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(
      !resCheckMilestones.data.milestones.some((m) => m._id === milestoneAlpha._id),
      'Deleted milestone no longer appears in milestones list'
    );

    // ----------------------------------------------------
    // Test 13: Activity Log Integration
    // ----------------------------------------------------
    console.log('\n--- Test 13: Activity Log Integration ---');
    const resLogs = await request(
      'GET',
      `/activity/${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resLogs.status === 200, 'Project activity logs retrieved successfully');
    const logActions = resLogs.data.activities?.map((a) => a.action) || [];
    assert(
      logActions.includes('task_scheduled'),
      'Activity log recorded "task_scheduled" action'
    );
    assert(
      logActions.includes('milestone_created'),
      'Activity log recorded "milestone_created" action'
    );
    assert(
      logActions.includes('milestone_deleted'),
      'Activity log recorded "milestone_deleted" action'
    );

    // ----------------------------------------------------
    // Test 14: Notification Integration
    // ----------------------------------------------------
    console.log('\n--- Test 14: Notification Integration ---');
    const resBobNotifs = await request('GET', '/notifications', {
      Authorization: `Bearer ${tokenBob}`,
    });
    assert(resBobNotifs.status === 200, 'Bob notifications retrieved');
    assert(
      resBobNotifs.data.notifications?.some((n) => n.project?._id === projectAlpha._id),
      'Bob received project scheduling notification'
    );

    // ----------------------------------------------------
    // Test 15: Empty Calendar Behavior
    // ----------------------------------------------------
    console.log('\n--- Test 15: Empty Calendar Behavior ---');
    const resDianaEvents = await request('GET', '/calendar/events', {
      Authorization: `Bearer ${tokenDiana}`,
    });
    assert(resDianaEvents.status === 200, 'Empty-calendar Diana returns HTTP 200');
    assert(resDianaEvents.data.events.length === 0, 'Zero events returned for Diana without errors');

    const resDianaMilestones = await request('GET', '/calendar/milestones', {
      Authorization: `Bearer ${tokenDiana}`,
    });
    assert(resDianaMilestones.status === 200, 'Empty milestones returned for Diana without errors');

    // ----------------------------------------------------
    // Test 16: Existing Task Management Functionality
    // ----------------------------------------------------
    console.log('\n--- Test 16: Existing Task Management Functionality ---');
    const resTaskDetail = await request('GET', `/tasks/${taskAlpha1._id}`, {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resTaskDetail.status === 200 && resTaskDetail.data.task, 'Existing task details API works normally');

    // ----------------------------------------------------
    // Test 17: Existing Dashboard and Analytics Functionality
    // ----------------------------------------------------
    console.log('\n--- Test 17: Existing Dashboard and Analytics Functionality ---');
    const resOverview = await request('GET', '/analytics/overview', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resOverview.status === 200 && resOverview.data.overview.totalProjects >= 1, 'Analytics overview works normally');

    // ----------------------------------------------------
    // Test 18: Existing Global Search Functionality
    // ----------------------------------------------------
    console.log('\n--- Test 18: Existing Global Search Functionality ---');
    const resSearch = await request('GET', '/search?q=Scheduling', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resSearch.status === 200 && resSearch.data.success, 'Global search works normally');

    console.log('\n=====================================================');
    console.log(`📊 TEST SUMMARY: ${passCount} PASSED | ${failCount} FAILED`);
    console.log('=====================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error in Phase 16:', err);
    process.exit(1);
  }
}

runTests();
