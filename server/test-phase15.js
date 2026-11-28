/**
 * Automated Test Suite for Phase 15: Dashboard, Reports & Productivity Analytics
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
          raw: data,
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
  console.log('📊 STARTING PHASE 15 ANALYTICS & DASHBOARD TESTS');
  console.log('=====================================================\n');

  const timestamp = Date.now();
  const aliceEmail = `alice.analytics.${timestamp}@example.com`;
  const bobEmail = `bob.analytics.${timestamp}@example.com`;
  const charlieEmail = `charlie.analytics.${timestamp}@example.com`;
  const dianaEmail = `diana.analytics.${timestamp}@example.com`;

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
  let taskAlpha3 = null;
  let taskAlpha4 = null;

  let projectCharlie = null;

  try {
    // ----------------------------------------------------
    // Setup: Register Test Users
    // ----------------------------------------------------
    console.log('--- Setup: Registering Test Users for Phase 15 ---');
    const resA = await request('POST', '/auth/register', {}, {
      fullName: 'Alice Manager',
      username: `alice_mgr_${timestamp}`,
      email: aliceEmail,
      password: 'Password123!',
      department: 'Engineering',
    });
    assert(resA.status === 201 && resA.data.token, 'Owner Alice registered with token');
    tokenAlice = resA.data.token;
    userAlice = resA.data.user;

    const resB = await request('POST', '/auth/register', {}, {
      fullName: 'Bob Developer',
      username: `bob_dev_${timestamp}`,
      email: bobEmail,
      password: 'Password123!',
      department: 'Frontend',
    });
    assert(resB.status === 201 && resB.data.token, 'Member Bob registered with token');
    tokenBob = resB.data.token;
    userBob = resB.data.user;

    const resC = await request('POST', '/auth/register', {}, {
      fullName: 'Charlie Unrelated',
      username: `charlie_un_${timestamp}`,
      email: charlieEmail,
      password: 'Password123!',
      department: 'Finance',
    });
    assert(resC.status === 201 && resC.data.token, 'External Charlie registered with token');
    tokenCharlie = resC.data.token;
    userCharlie = resC.data.user;

    const resD = await request('POST', '/auth/register', {}, {
      fullName: 'Diana Newbie',
      username: `diana_new_${timestamp}`,
      email: dianaEmail,
      password: 'Password123!',
      department: 'Operations',
    });
    assert(resD.status === 201 && resD.data.token, 'Empty-dashboard Diana registered with token');
    tokenDiana = resD.data.token;
    userDiana = resD.data.user;

    // ----------------------------------------------------
    // Setup: Create Project Alpha & Tasks
    // ----------------------------------------------------
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 14);

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 3);

    const resProjA = await request('POST', '/projects', { Authorization: `Bearer ${tokenAlice}` }, {
      name: `Alpha Analytics Platform ${timestamp}`,
      description: 'Analytics engine and reporting platform.',
      status: 'active',
      priority: 'high',
      dueDate: futureDate.toISOString(),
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

    // Task 1: To Do, assigned to Bob, Medium priority
    const resT1 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Design Chart Widgets ${timestamp}`,
      project: projectAlpha._id,
      assignedTo: userBob._id,
      status: 'todo',
      priority: 'medium',
      dueDate: futureDate.toISOString(),
    });
    assert(resT1.status === 201 && resT1.data.task, 'Task 1 (To-Do) created');
    taskAlpha1 = resT1.data.task;

    // Task 2: In-Progress, assigned to Alice, High priority
    const resT2 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Build Aggregation Pipelines ${timestamp}`,
      project: projectAlpha._id,
      assignedTo: userAlice._id,
      status: 'in-progress',
      priority: 'high',
      dueDate: futureDate.toISOString(),
    });
    assert(resT2.status === 201 && resT2.data.task, 'Task 2 (In-Progress) created');
    taskAlpha2 = resT2.data.task;

    // Task 3: Completed, assigned to Bob, Urgent priority
    const resT3 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Optimize Query Performance ${timestamp}`,
      project: projectAlpha._id,
      assignedTo: userBob._id,
      status: 'done',
      priority: 'urgent',
      dueDate: futureDate.toISOString(),
    });
    assert(resT3.status === 201 && resT3.data.task, 'Task 3 (Done) created');
    taskAlpha3 = resT3.data.task;

    // Task 4: Overdue Task (dueDate in past, status todo), assigned to Bob, Low priority
    const resT4 = await request('POST', '/tasks', { Authorization: `Bearer ${tokenAlice}` }, {
      title: `Legacy Audit Export ${timestamp}`,
      project: projectAlpha._id,
      assignedTo: userBob._id,
      status: 'todo',
      priority: 'low',
      dueDate: pastDate.toISOString(),
    });
    assert(resT4.status === 201 && resT4.data.task, 'Task 4 (Overdue) created');
    taskAlpha4 = resT4.data.task;

    // ----------------------------------------------------
    // Setup: Charlie creates private project & task
    // ----------------------------------------------------
    const resProjC = await request('POST', '/projects', { Authorization: `Bearer ${tokenCharlie}` }, {
      name: `Charlie Secret Portfolio ${timestamp}`,
      description: 'Private financial statements.',
      status: 'active',
    });
    assert(resProjC.status === 201 && resProjC.data.project, 'Charlie created private project');
    projectCharlie = resProjC.data.project;

    await request('POST', '/tasks', { Authorization: `Bearer ${tokenCharlie}` }, {
      title: `Charlie Internal Audit ${timestamp}`,
      project: projectCharlie._id,
      status: 'todo',
    });

    // ----------------------------------------------------
    // Test 1: Analytics Endpoint Authentication
    // ----------------------------------------------------
    console.log('\n--- Test 1: Analytics Endpoint Authentication ---');
    const resUnauthOverview = await request('GET', '/analytics/overview');
    assert(resUnauthOverview.status === 401, 'Overview rejected without token (HTTP 401)');

    const resUnauthStatus = await request('GET', '/analytics/task-status');
    assert(resUnauthStatus.status === 401, 'Task status rejected without token (HTTP 401)');

    const resUnauthPriority = await request('GET', '/analytics/task-priority');
    assert(resUnauthPriority.status === 401, 'Task priority rejected without token (HTTP 401)');

    // ----------------------------------------------------
    // Test 2: Overview Statistics
    // ----------------------------------------------------
    console.log('\n--- Test 2: Overview Statistics ---');
    const resOverview = await request('GET', '/analytics/overview', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resOverview.status === 200, 'GET /api/analytics/overview returns HTTP 200');
    const ov = resOverview.data.overview;
    assert(ov.totalProjects >= 1, `Overview totalProjects is positive (${ov.totalProjects})`);
    assert(ov.activeProjects >= 1, `Overview activeProjects is positive (${ov.activeProjects})`);
    assert(ov.totalTasks >= 4, `Overview totalTasks includes created tasks (${ov.totalTasks})`);
    assert(ov.completedTasks >= 1, `Overview completedTasks includes Task 3 (${ov.completedTasks})`);
    assert(ov.pendingTasks >= 2, `Overview pendingTasks includes Task 1 and Task 4 (${ov.pendingTasks})`);
    assert(ov.inProgressTasks >= 1, `Overview inProgressTasks includes Task 2 (${ov.inProgressTasks})`);
    assert(ov.overdueTasks >= 1, `Overview overdueTasks detects past-due Task 4 (${ov.overdueTasks})`);
    assert(ov.myAssignedTasks >= 1, `Overview myAssignedTasks counts Alice task (${ov.myAssignedTasks})`);
    assert(typeof ov.completionRate === 'number' && ov.completionRate > 0, `Completion rate calculated (${ov.completionRate}%)`);

    // ----------------------------------------------------
    // Test 3: Task Status Distribution
    // ----------------------------------------------------
    console.log('\n--- Test 3: Task Status Distribution ---');
    const resStatus = await request('GET', '/analytics/task-status', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resStatus.status === 200, 'GET /api/analytics/task-status returns HTTP 200');
    assert(Array.isArray(resStatus.data.distribution), 'Distribution returned as array');
    const todoItem = resStatus.data.distribution.find((d) => d.status === 'todo');
    const inProgItem = resStatus.data.distribution.find((d) => d.status === 'in-progress');
    const doneItem = resStatus.data.distribution.find((d) => d.status === 'done');
    assert(todoItem && todoItem.count >= 2, 'To-do category accurately counted');
    assert(inProgItem && inProgItem.count >= 1, 'In-progress category accurately counted');
    assert(doneItem && doneItem.count >= 1, 'Completed category accurately counted');
    assert(typeof todoItem.percentage === 'number', 'Percentages calculated for status distribution');

    // ----------------------------------------------------
    // Test 4: Task Priority Distribution
    // ----------------------------------------------------
    console.log('\n--- Test 4: Task Priority Distribution ---');
    const resPriority = await request('GET', '/analytics/task-priority', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resPriority.status === 200, 'GET /api/analytics/task-priority returns HTTP 200');
    assert(Array.isArray(resPriority.data.distribution), 'Priority distribution returned as array');
    const lowP = resPriority.data.distribution.find((p) => p.priority === 'low');
    const medP = resPriority.data.distribution.find((p) => p.priority === 'medium');
    const highP = resPriority.data.distribution.find((p) => p.priority === 'high');
    const urgentP = resPriority.data.distribution.find((p) => p.priority === 'urgent');
    assert(lowP && lowP.count >= 1, 'Low priority task counted');
    assert(medP && medP.count >= 1, 'Medium priority task counted');
    assert(highP && highP.count >= 1, 'High priority task counted');
    assert(urgentP && urgentP.count >= 1, 'Urgent priority task counted');

    // ----------------------------------------------------
    // Test 5: Productivity Calculations
    // ----------------------------------------------------
    console.log('\n--- Test 5: Productivity Calculations ---');
    const resProdBob = await request('GET', '/analytics/productivity', {
      Authorization: `Bearer ${tokenBob}`,
    });
    assert(resProdBob.status === 200, 'GET /api/analytics/productivity returns HTTP 200');
    assert(Array.isArray(resProdBob.data.trends), 'Productivity trends returned as array');
    const bStats = resProdBob.data.userStats;
    assert(bStats.assignedTotal >= 3, `Bob assigned tasks calculated (${bStats.assignedTotal})`);
    assert(bStats.assignedCompleted >= 1, `Bob completed tasks calculated (${bStats.assignedCompleted})`);
    assert(typeof bStats.completionRate === 'number', 'Personal completion rate calculated');

    // ----------------------------------------------------
    // Test 6: Project Progress Calculations
    // ----------------------------------------------------
    console.log('\n--- Test 6: Project Progress Calculations ---');
    const resProjects = await request('GET', '/analytics/projects', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resProjects.status === 200, 'GET /api/analytics/projects returns HTTP 200');
    assert(Array.isArray(resProjects.data.projects), 'Projects list returned as array');
    const alphaProjMetrics = resProjects.data.projects.find((p) => p._id === projectAlpha._id);
    assert(alphaProjMetrics, 'Project Alpha located in project analytics list');
    assert(alphaProjMetrics.totalTasks >= 4, 'Project Alpha totalTasks accurate');
    assert(alphaProjMetrics.completedTasks >= 1, 'Project Alpha completedTasks accurate');
    assert(typeof alphaProjMetrics.completionPercentage === 'number', 'Progress percentage calculated');
    assert(typeof alphaProjMetrics.isOverdue === 'boolean', 'isOverdue boolean flag present');

    // ----------------------------------------------------
    // Test 7: Team Performance Calculations
    // ----------------------------------------------------
    console.log('\n--- Test 7: Team Performance Calculations ---');
    const resTeam = await request('GET', '/analytics/team', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resTeam.status === 200, 'GET /api/analytics/team returns HTTP 200');
    assert(Array.isArray(resTeam.data.team), 'Team performance returned as array');
    const bobPerf = resTeam.data.team.find((m) => m.user?._id === userBob._id);
    assert(bobPerf, 'Bob located in team performance analytics');
    assert(bobPerf.assignedTasks >= 3, `Bob assigned tasks recorded (${bobPerf.assignedTasks})`);
    assert(bobPerf.completedTasks >= 1, `Bob completed tasks recorded (${bobPerf.completedTasks})`);
    assert(bobPerf.pendingTasks >= 2, `Bob pending tasks recorded (${bobPerf.pendingTasks})`);
    assert(bobPerf.overdueTasks >= 1, `Bob overdue tasks recorded (${bobPerf.overdueTasks})`);
    assert(typeof bobPerf.completionPercentage === 'number', 'Bob completion rate calculated');

    // ----------------------------------------------------
    // Test 8: Date Range Filtering
    // ----------------------------------------------------
    console.log('\n--- Test 8: Date Range Filtering ---');
    // Using past date range before project creation
    const resDateFilterPast = await request(
      'GET',
      '/analytics/overview?startDate=2021-01-01&endDate=2021-01-02',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resDateFilterPast.status === 200, 'Past date range returns HTTP 200');
    assert(resDateFilterPast.data.overview.totalTasks === 0, 'No tasks match past date filter');

    // Date range including today
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const resDateFilterToday = await request(
      'GET',
      `/analytics/overview?startDate=2024-01-01&endDate=${tomorrow.toISOString()}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resDateFilterToday.data.overview.totalTasks >= 4, 'Current date range encompasses created tasks');

    // ----------------------------------------------------
    // Test 9: Project Filtering
    // ----------------------------------------------------
    console.log('\n--- Test 9: Project Filtering ---');
    const resFilterProj = await request(
      'GET',
      `/analytics/overview?projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resFilterProj.status === 200, 'Project-scoped overview returns HTTP 200');
    assert(resFilterProj.data.overview.totalProjects === 1, 'Scoping to projectId sets totalProjects to 1');
    assert(resFilterProj.data.overview.totalTasks >= 4, 'Project Alpha tasks scoped correctly');

    // ----------------------------------------------------
    // Test 10: Invalid Query Parameter Handling
    // ----------------------------------------------------
    console.log('\n--- Test 10: Invalid Query Parameter Handling ---');
    const resInvalidProj = await request(
      'GET',
      '/analytics/overview?projectId=not-a-valid-id',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resInvalidProj.status === 400, 'Invalid projectId format rejected with HTTP 400');

    const resInvalidDate = await request(
      'GET',
      '/analytics/overview?startDate=invalid-date-string',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resInvalidDate.status === 400, 'Invalid startDate format rejected with HTTP 400');

    // ----------------------------------------------------
    // Test 11: Unauthorized Project Isolation
    // ----------------------------------------------------
    console.log('\n--- Test 11: Unauthorized Project Isolation ---');
    const resCharlieAlphaAccess = await request(
      'GET',
      `/analytics/overview?projectId=${projectAlpha._id}`,
      { Authorization: `Bearer ${tokenCharlie}` }
    );
    assert(
      resCharlieAlphaAccess.status === 403,
      'Unauthorized user Charlie rejected from accessing Project Alpha analytics (HTTP 403)'
    );

    // ----------------------------------------------------
    // Test 12: Private Project Data Protection
    // ----------------------------------------------------
    console.log('\n--- Test 12: Private Project Data Protection ---');
    const resCharlieOverview = await request('GET', '/analytics/overview', {
      Authorization: `Bearer ${tokenCharlie}`,
    });
    assert(resCharlieOverview.status === 200, 'Charlie overview query succeeds');
    assert(
      resCharlieOverview.data.overview.totalProjects === 1,
      'Charlie sees only 1 project (his own private project)'
    );

    const resCharlieTeam = await request('GET', '/analytics/team', {
      Authorization: `Bearer ${tokenCharlie}`,
    });
    assert(
      !resCharlieTeam.data.team.some((m) => m.user?._id === userAlice._id || m.user?._id === userBob._id),
      'Charlie team analytics strictly excludes Alice and Bob'
    );

    // ----------------------------------------------------
    // Test 13: Empty Dashboard Behavior
    // ----------------------------------------------------
    console.log('\n--- Test 13: Empty Dashboard Behavior ---');
    const resDianaOverview = await request('GET', '/analytics/overview', {
      Authorization: `Bearer ${tokenDiana}`,
    });
    assert(resDianaOverview.status === 200, 'Empty-dashboard user Diana returns HTTP 200');
    const dOv = resDianaOverview.data.overview;
    assert(
      dOv.totalProjects === 0 && dOv.totalTasks === 0 && dOv.completionRate === 0,
      'Zero counts returned gracefully for user with no projects'
    );

    const resDianaProjects = await request('GET', '/analytics/projects', {
      Authorization: `Bearer ${tokenDiana}`,
    });
    assert(resDianaProjects.status === 200 && resDianaProjects.data.projects.length === 0, 'Empty projects array returned for Diana');

    const resDianaTeam = await request('GET', '/analytics/team', {
      Authorization: `Bearer ${tokenDiana}`,
    });
    assert(resDianaTeam.status === 200 && resDianaTeam.data.team.length === 0, 'Empty team array returned for Diana');

    // ----------------------------------------------------
    // Test 14: CSV Export Functionality
    // ----------------------------------------------------
    console.log('\n--- Test 14: CSV Export Functionality ---');
    const resCsvProjects = await request(
      'GET',
      '/analytics/reports?reportType=projects&format=csv',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resCsvProjects.status === 200, 'Projects report CSV returns HTTP 200');
    assert(
      resCsvProjects.headers['content-type']?.includes('text/csv'),
      'Content-Type is text/csv for CSV report export'
    );
    assert(
      resCsvProjects.raw.includes('Project Name') && resCsvProjects.raw.includes('Alpha Analytics Platform'),
      'CSV contains project header and project record'
    );

    const resCsvTeam = await request(
      'GET',
      '/analytics/reports/export?reportType=team',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resCsvTeam.status === 200, '/analytics/reports/export endpoint returns HTTP 200');
    assert(
      resCsvTeam.raw.includes('Member Name') && resCsvTeam.raw.includes('Bob Developer'),
      'CSV contains team header and team member record'
    );

    // ----------------------------------------------------
    // Test 15: Existing Phase 1–14 Functionality Remains Operational
    // ----------------------------------------------------
    console.log('\n--- Test 15: Existing Phase 1–14 Functionality Remains Operational ---');
    const resHealth = await request('GET', '/health');
    assert(resHealth.status === 200 && resHealth.data.status === 'healthy', 'Health check operational');

    const resMe = await request('GET', '/auth/me', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resMe.status === 200 && resMe.data.user.email === aliceEmail, 'Auth /auth/me operational');

    const resSearch = await request(
      'GET',
      '/search?q=Analytics',
      { Authorization: `Bearer ${tokenAlice}` }
    );
    assert(resSearch.status === 200 && resSearch.data.success, 'Global search operational');

    const resNotif = await request('GET', '/notifications', {
      Authorization: `Bearer ${tokenAlice}`,
    });
    assert(resNotif.status === 200, 'Notifications operational');

    console.log('\n=====================================================');
    console.log(`📊 TEST SUMMARY: ${passCount} PASSED | ${failCount} FAILED`);
    console.log('=====================================================\n');

    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal test error in Phase 15:', err);
    process.exit(1);
  }
}

runTests();
