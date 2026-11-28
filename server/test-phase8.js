import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = 'http://127.0.0.1:5000/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = { text: await res.text() };
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('=====================================================');
  console.log('🧪 STARTING PHASE 8 ADVANCED TASK ASSIGNMENT & KANBAN');
  console.log('=====================================================\n');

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

  try {
    const timestamp = Date.now().toString().slice(-6);

    // Setup:
    // User A: Project Owner
    // User B: Project Member 1
    // User C: Project Member 2
    // User D: Unrelated User
    const userAData = {
      fullName: 'Alice Lead',
      username: `al8_${timestamp}`,
      email: `al8_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Lead',
    };
    const userBData = {
      fullName: 'Bob Dev',
      username: `bo8_${timestamp}`,
      email: `bo8_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Frontend Dev',
    };
    const userCData = {
      fullName: 'Charlie Tester',
      username: `ch8_${timestamp}`,
      email: `ch8_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'QA Engineer',
    };
    const userDData = {
      fullName: 'David Unrelated',
      username: `da8_${timestamp}`,
      email: `da8_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'External User',
    };

    console.log('--- Registering Users for Phase 8 ---');
    const regA = await request('/auth/register', { method: 'POST', body: JSON.stringify(userAData) });
    const regB = await request('/auth/register', { method: 'POST', body: JSON.stringify(userBData) });
    const regC = await request('/auth/register', { method: 'POST', body: JSON.stringify(userCData) });
    const regD = await request('/auth/register', { method: 'POST', body: JSON.stringify(userDData) });

    assert(regA.status === 201, 'Owner Alice registered');
    assert(regB.status === 201, 'Member Bob registered');
    assert(regC.status === 201, 'Member Charlie registered');
    assert(regD.status === 201, 'Unrelated David registered');

    const tokenA = regA.data.token;
    const userA = regA.data.user;
    const tokenB = regB.data.token;
    const userB = regB.data.user;
    const tokenC = regC.data.token;
    const userC = regC.data.user;
    const tokenD = regD.data.token;
    const userD = regD.data.user;

    const headersA = { Authorization: `Bearer ${tokenA}` };
    const headersB = { Authorization: `Bearer ${tokenB}` };
    const headersC = { Authorization: `Bearer ${tokenC}` };
    const headersD = { Authorization: `Bearer ${tokenD}` };

    // Setup Project and add Bob & Charlie as members
    console.log('\n--- Setting up Project and Team Members ---');
    const projectRes = await request('/projects', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        name: `Interactive Kanban Sprint ${timestamp}`,
        description: 'Test project for Phase 8 Kanban drag/drop and assignment flows',
      }),
    });
    assert(projectRes.status === 201, 'Project created');
    const projectId = projectRes.data.project._id;

    await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userB._id }),
    });
    await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userC._id }),
    });

    // Create an initial Task in 'todo' status
    const taskRes = await request('/tasks', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        title: 'Build drag-and-drop workflow board',
        description: 'Implement drag-over and drop handlers on Kanban columns.',
        project: projectId,
        status: 'todo',
        priority: 'high',
      }),
    });
    assert(taskRes.status === 201, 'Initial task created in To Do column');
    const taskId = taskRes.data.task._id;

    // Test 1: Assign a task to a project member (Bob)
    console.log('\n--- Test 1: Assign Task to a Project Member ---');
    const assignRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userB._id }),
    });

    assert(
      assignRes.status === 200 &&
        assignRes.data.task.assignedTo &&
        (assignRes.data.task.assignedTo._id === userB._id ||
          assignRes.data.task.assignedTo === userB._id),
      'Task assigned to Member Bob (populated with name & avatar)'
    );

    // Test 2: Change task assignee to Charlie
    console.log('\n--- Test 2: Change Task Assignee ---');
    const reassignRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userC._id }),
    });

    assert(
      reassignRes.status === 200 &&
        reassignRes.data.task.assignedTo &&
        (reassignRes.data.task.assignedTo._id === userC._id ||
          reassignRes.data.task.assignedTo === userC._id),
      'Task reassigned to Member Charlie successfully'
    );

    // Test 3: Remove task assignment (unassign / set null)
    console.log('\n--- Test 3: Remove Task Assignment ---');
    const unassignRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: null }),
    });

    assert(
      unassignRes.status === 200 && unassignRes.data.task.assignedTo === null,
      'Task assignment successfully removed (set to null / unassigned)'
    );

    // Test 4: Reject assignment to unrelated users (David)
    console.log('\n--- Test 4: Reject Assignment to Unrelated User ---');
    const rejectUnrelatedRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userD._id }),
    });

    assert(
      rejectUnrelatedRes.status === 400 && !rejectUnrelatedRes.data.success,
      'Assignment to non-member David rejected with HTTP 400'
    );

    // Test 5: Drag / move task to In Progress
    console.log('\n--- Test 5: Drag Task to In Progress ---');
    const dragInProgressRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersB,
      body: JSON.stringify({ status: 'in_progress' }),
    });

    assert(
      dragInProgressRes.status === 200 &&
        (dragInProgressRes.data.task.status === 'in_progress' ||
          dragInProgressRes.data.task.status === 'in-progress'),
      'Task status successfully moved to In Progress'
    );

    // Test 6: Verify status update in MongoDB directly
    console.log('\n--- Test 6: Verify Status Update in MongoDB ---');
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
    await mongoose.connect(mongoUri);
    const db = mongoose.connection.db;
    const taskInDB = await db.collection('tasks').findOne({ _id: new mongoose.Types.ObjectId(taskId) });

    assert(
      taskInDB !== null &&
        (taskInDB.status === 'in_progress' || taskInDB.status === 'in-progress'),
      'MongoDB confirms status was persisted as In Progress'
    );

    // Test 7: Drag / move task to In Review
    console.log('\n--- Test 7: Drag Task to In Review ---');
    const dragInReviewRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersB,
      body: JSON.stringify({ status: 'in_review' }),
    });

    assert(
      dragInReviewRes.status === 200 &&
        (dragInReviewRes.data.task.status === 'in_review' ||
          dragInReviewRes.data.task.status === 'review'),
      'Task status successfully moved to In Review'
    );

    // Test 8: Drag / move task to Done
    console.log('\n--- Test 8: Drag Task to Done ---');
    const dragDoneRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersB,
      body: JSON.stringify({ status: 'completed' }),
    });

    assert(
      dragDoneRes.status === 200 &&
        (dragDoneRes.data.task.status === 'completed' ||
          dragDoneRes.data.task.status === 'done'),
      'Task status successfully moved to Done'
    );

    // Test 9: Verify task status after refreshing / querying task details
    console.log('\n--- Test 9: Verify Task Status Persistence ---');
    const getTaskFreshRes = await request(`/tasks/${taskId}`, {
      method: 'GET',
      headers: headersC,
    });

    assert(
      getTaskFreshRes.status === 200 &&
        (getTaskFreshRes.data.task.status === 'completed' ||
          getTaskFreshRes.data.task.status === 'done'),
      'Queried task details confirm task remains in Done status'
    );

    // Test 10: Advanced Task Filtering (Assignee, Priority, Status, CreatedBy)
    console.log('\n--- Test 10: Advanced Task Filtering ---');
    // Reassign task to Bob
    await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userB._id }),
    });

    // Query tasks assigned to Bob (as Bob using assignedTo=me)
    const bobTasksRes = await request('/tasks?assignedTo=me', {
      method: 'GET',
      headers: headersB,
    });

    assert(
      bobTasksRes.status === 200 &&
        bobTasksRes.data.tasks.some((t) => t._id === taskId),
      'User Bob retrieves tasks assigned to him via assignedTo=me'
    );

    // Query tasks created by Alice via createdBy=me
    const aliceCreatedRes = await request('/tasks?createdBy=me', {
      method: 'GET',
      headers: headersA,
    });

    assert(
      aliceCreatedRes.status === 200 &&
        aliceCreatedRes.data.tasks.some((t) => t._id === taskId),
      'User Alice retrieves tasks created by her via createdBy=me'
    );

    // Query project tasks filtered by assignee Bob
    const projectFilterRes = await request(
      `/projects/${projectId}/tasks?assignee=${userB._id}`,
      {
        method: 'GET',
        headers: headersA,
      }
    );

    assert(
      projectFilterRes.status === 200 &&
        projectFilterRes.data.tasks.every(
          (t) => (t.assignedTo?._id || t.assignedTo) === userB._id
        ),
      'Project tasks filter by assignee returns only matching tasks'
    );

    await mongoose.disconnect();

    console.log('\n=====================================================');
    console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
    console.log('=====================================================');

    if (failed > 0) process.exit(1);
    else process.exit(0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
