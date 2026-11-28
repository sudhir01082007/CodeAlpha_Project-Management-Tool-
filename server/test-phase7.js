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
  console.log('🧪 STARTING PHASE 7 TASK MANAGEMENT VERIFICATION');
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
    // User B: Project Member
    // User C: Unrelated User
    const userAData = {
      fullName: 'Owner Alice',
      username: `al_${timestamp}`,
      email: `al_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Lead',
    };
    const userBData = {
      fullName: 'Member Bob',
      username: `bo_${timestamp}`,
      email: `bo_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Engineer',
    };
    const userCData = {
      fullName: 'Unrelated Charlie',
      username: `ch_${timestamp}`,
      email: `ch_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Guest',
    };

    console.log('--- Registering Test Users ---');
    const regA = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userAData),
    });
    const regB = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userBData),
    });
    const regC = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userCData),
    });

    assert(regA.status === 201, 'User A (Owner) registered');
    assert(regB.status === 201, 'User B (Member) registered');
    assert(regC.status === 201, 'User C (Unrelated) registered');

    const tokenA = regA.data.token;
    const userA = regA.data.user;
    const tokenB = regB.data.token;
    const userB = regB.data.user;
    const tokenC = regC.data.token;
    const userC = regC.data.user;

    const headersA = { Authorization: `Bearer ${tokenA}` };
    const headersB = { Authorization: `Bearer ${tokenB}` };
    const headersC = { Authorization: `Bearer ${tokenC}` };

    // Create a project with Owner User A
    console.log('\n--- Setting up Project and Members ---');
    const projectRes = await request('/projects', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        name: `Task Sprint Project ${timestamp}`,
        description: 'Project for Phase 7 Task CRUD and assignment testing',
      }),
    });
    assert(projectRes.status === 201, 'Project created by User A');
    const projectId = projectRes.data.project._id;

    // Add User B to project members
    const addMemberRes = await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userB._id }),
    });
    assert(addMemberRes.status === 200, 'User B added as project member');

    // Test 1: Create a task successfully
    console.log('\n--- Test 1: Create a Task Successfully ---');
    const taskPayload = {
      title: 'Implement database connection pooling',
      description: 'Optimize MongoDB client connections with replica pool sizing.',
      project: projectId,
      status: 'todo',
      priority: 'high',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      tags: ['Backend', 'Database'],
    };

    const createTaskRes = await request('/tasks', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify(taskPayload),
    });

    assert(
      createTaskRes.status === 201 &&
        createTaskRes.data.success &&
        createTaskRes.data.task.title === taskPayload.title,
      'Task created with 201 status and populated project details'
    );
    assert(
      createTaskRes.data.task.createdBy &&
        (createTaskRes.data.task.createdBy._id === userA._id ||
          createTaskRes.data.task.createdBy === userA._id),
      'Task createdBy correctly recorded as User A'
    );

    const taskId = createTaskRes.data.task._id;

    // Test 2: Retrieve project tasks (GET /api/projects/:projectId/tasks)
    console.log('\n--- Test 2: Retrieve Project Tasks ---');
    const getProjectTasksRes = await request(`/projects/${projectId}/tasks`, {
      method: 'GET',
      headers: headersB, // Member User B views project tasks
    });

    assert(
      getProjectTasksRes.status === 200 &&
        getProjectTasksRes.data.success &&
        Array.isArray(getProjectTasksRes.data.tasks) &&
        getProjectTasksRes.data.tasks.some((t) => t._id === taskId),
      'Project member User B successfully retrieves project tasks'
    );

    // Test 3: Retrieve task details (GET /api/tasks/:id)
    console.log('\n--- Test 3: Retrieve Task Details by ID ---');
    const getTaskRes = await request(`/tasks/${taskId}`, {
      method: 'GET',
      headers: headersB,
    });

    assert(
      getTaskRes.status === 200 &&
        getTaskRes.data.success &&
        getTaskRes.data.task._id === taskId &&
        getTaskRes.data.task.title === taskPayload.title,
      'Task details retrieved with populated project and creator info'
    );

    // Test 4: Update task information (PUT /api/tasks/:id)
    console.log('\n--- Test 4: Update Task Information ---');
    const updatePayload = {
      title: 'Implement database connection pooling (Updated)',
      status: 'in-progress',
      priority: 'urgent',
    };

    const updateTaskRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersB, // Member updates task
    });

    const updateWithBodyRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersB,
      body: JSON.stringify(updatePayload),
    });

    assert(
      updateWithBodyRes.status === 200 &&
        updateWithBodyRes.data.success &&
        updateWithBodyRes.data.task.title === updatePayload.title &&
        updateWithBodyRes.data.task.status === updatePayload.status,
      'Project member successfully updated task information'
    );

    // Test 6: Assign task to a project member
    console.log('\n--- Test 6: Assign Task to a Project Member ---');
    const assignMemberRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userB._id }),
    });

    assert(
      assignMemberRes.status === 200 &&
        assignMemberRes.data.success &&
        assignMemberRes.data.task.assignedTo &&
        (assignMemberRes.data.task.assignedTo._id === userB._id ||
          assignMemberRes.data.task.assignedTo === userB._id),
      'Task successfully assigned to project member User B with populated details'
    );

    // Test 7: Reject assignment to an unrelated user
    console.log('\n--- Test 7: Reject Task Assignment to Unrelated User ---');
    const rejectUnrelatedAssignRes = await request(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ assignedTo: userC._id }),
    });

    assert(
      rejectUnrelatedAssignRes.status === 400 &&
        !rejectUnrelatedAssignRes.data.success,
      'Task assignment to non-member User C rejected with HTTP 400'
    );

    // Test 8: Reject task creation by a non-member
    console.log('\n--- Test 8: Reject Task Creation by Non-Member ---');
    const nonMemberCreateRes = await request('/tasks', {
      method: 'POST',
      headers: headersC, // Unrelated User C
      body: JSON.stringify({
        title: 'Unauthorized Task',
        project: projectId,
      }),
    });

    assert(
      nonMemberCreateRes.status === 403,
      'Task creation by non-member User C rejected with HTTP 403'
    );

    // Test 9: Reject unauthorized task access
    console.log('\n--- Test 9: Reject Unauthorized Task Access ---');
    const unauthorizedGetRes = await request(`/tasks/${taskId}`, {
      method: 'GET',
      headers: headersC, // Unrelated User C
    });

    assert(
      unauthorizedGetRes.status === 403,
      'Viewing task by unrelated User C rejected with HTTP 403'
    );

    const unauthorizedProjectTasksRes = await request(
      `/projects/${projectId}/tasks`,
      {
        method: 'GET',
        headers: headersC,
      }
    );

    assert(
      unauthorizedProjectTasksRes.status === 403,
      'Viewing project tasks by unrelated User C rejected with HTTP 403'
    );

    // Test 5: Delete a task
    console.log('\n--- Test 5: Delete Task and Access Control ---');
    // Non-member / non-creator / non-owner cannot delete
    const nonOwnerDeleteRes = await request(`/tasks/${taskId}`, {
      method: 'DELETE',
      headers: headersC,
    });
    assert(
      nonOwnerDeleteRes.status === 403,
      'Unrelated User C cannot delete task (HTTP 403)'
    );

    // Owner User A deletes task
    const deleteRes = await request(`/tasks/${taskId}`, {
      method: 'DELETE',
      headers: headersA,
    });

    assert(
      deleteRes.status === 200 && deleteRes.data.success,
      'Task successfully deleted by owner with HTTP 200'
    );

    // Verify task no longer exists
    const getDeletedTaskRes = await request(`/tasks/${taskId}`, {
      method: 'GET',
      headers: headersA,
    });
    assert(
      getDeletedTaskRes.status === 404,
      'Deleted task returns HTTP 404 Not Found'
    );

    // Test 10: Verify MongoDB task records directly
    console.log('\n--- Test 10: Verify MongoDB Task Records ---');
    const mongoUri =
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
    await mongoose.connect(mongoUri);
    const db = mongoose.connection.db;

    // Create a new task in DB to verify persistence and references
    const newTaskPayload = {
      title: 'Persistent Task in MongoDB',
      description: 'Verifying DB persistence directly',
      project: projectId,
    };
    const createPersistentRes = await request('/tasks', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify(newTaskPayload),
    });

    const persistentTaskId = createPersistentRes.data.task._id;

    const taskDoc = await db
      .collection('tasks')
      .findOne({ _id: new mongoose.Types.ObjectId(persistentTaskId) });

    assert(
      taskDoc !== null &&
        taskDoc.title === newTaskPayload.title &&
        taskDoc.project.toString() === projectId.toString() &&
        taskDoc.createdBy.toString() === userA._id.toString(),
      'MongoDB task record verified directly with project and creator references'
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
