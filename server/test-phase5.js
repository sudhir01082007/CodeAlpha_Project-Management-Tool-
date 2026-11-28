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
  console.log('🧪 STARTING PHASE 5 VERIFICATION TEST SUITE');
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
    // Setup test users: User A (Owner), User B (Member to add), User C (Unrelated user)
    const timestamp = Date.now().toString().slice(-6);
    const userAData = {
      fullName: 'Alice ProjectOwner',
      username: `alice_${timestamp}`,
      email: `alice_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Manager',
    };
    const userBData = {
      fullName: 'Bob TeamMember',
      username: `bob_${timestamp}`,
      email: `bob_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Full Stack Developer',
    };
    const userCData = {
      fullName: 'Charlie Unrelated',
      username: `charlie_${timestamp}`,
      email: `charlie_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Designer',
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

    if (regC.status !== 201) {
      console.log('regC status:', regC.status, 'data:', regC.data);
    }

    assert(regA.status === 201 && regA.data.token, 'User A (Owner) registered');
    assert(regB.status === 201 && regB.data.token, 'User B (Member) registered');
    assert(regC.status === 201 && regC.data.token, 'User C (Unrelated) registered');

    const tokenA = regA.data.token;
    const userA = regA.data.user;
    const tokenB = regB.data.token;
    const userB = regB.data.user;
    const tokenC = regC.data.token;
    const userC = regC.data.user;

    const authHeadersA = { Authorization: `Bearer ${tokenA}` };
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };
    const authHeadersC = { Authorization: `Bearer ${tokenC}` };

    // Test 1: Create a Project
    console.log('\n--- Test 1: Create Project (POST /api/projects) ---');
    const projectPayload = {
      name: `Cloud Platform Migration ${timestamp}`,
      title: `Cloud Platform Migration ${timestamp}`,
      description: 'Enterprise container orchestration and microservice transition.',
      category: 'DevOps / Cloud',
      status: 'planning',
      priority: 'high',
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString(),
      color: '#4f46e5',
    };

    const createRes = await request('/projects', {
      method: 'POST',
      headers: authHeadersA,
      body: JSON.stringify(projectPayload),
    });

    assert(
      createRes.status === 201 &&
        createRes.data.success &&
        createRes.data.project.name === projectPayload.name,
      'Project created successfully with 201 status'
    );
    assert(
      createRes.data.project.owner &&
        (createRes.data.project.owner._id === userA._id ||
          createRes.data.project.owner === userA._id),
      'Owner automatically set to logged-in user A'
    );
    assert(
      Array.isArray(createRes.data.project.members) &&
        createRes.data.project.members.some(
          (m) => (m._id || m) === userA._id
        ),
      'Owner automatically included in project members array'
    );

    const projectId = createRes.data.project._id;

    // Test 2: Retrieve User Projects (GET /api/projects)
    console.log('\n--- Test 2: Retrieve User Projects (GET /api/projects) ---');
    const getProjectsRes = await request('/projects', {
      method: 'GET',
      headers: authHeadersA,
    });

    assert(
      getProjectsRes.status === 200 &&
        getProjectsRes.data.success &&
        Array.isArray(getProjectsRes.data.projects) &&
        getProjectsRes.data.projects.some((p) => p._id === projectId),
      'User A retrieves projects list containing newly created project'
    );

    // Test 3: Retrieve Project Details by ID (GET /api/projects/:id)
    console.log('\n--- Test 3: Retrieve Project Details by ID (GET /api/projects/:id) ---');
    const getByIdRes = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: authHeadersA,
    });

    assert(
      getByIdRes.status === 200 &&
        getByIdRes.data.success &&
        getByIdRes.data.project._id === projectId &&
        getByIdRes.data.project.name === projectPayload.name,
      'Project details retrieved with populated owner & members'
    );

    // Test 4: Update Project (PUT /api/projects/:id)
    console.log('\n--- Test 4: Update Project (PUT /api/projects/:id) ---');
    const updatePayload = {
      name: `Cloud Platform Migration Updated ${timestamp}`,
      status: 'active',
      priority: 'high',
      description: 'Updated enterprise microservices deployment pipeline.',
    };

    const updateRes = await request(`/projects/${projectId}`, {
      method: 'PUT',
      headers: authHeadersA,
      body: JSON.stringify(updatePayload),
    });

    assert(
      updateRes.status === 200 &&
        updateRes.data.success &&
        updateRes.data.project.name === updatePayload.name &&
        updateRes.data.project.status === 'active',
      'Project updated successfully by owner'
    );

    // Test 5: Add Project Member (POST /api/projects/:id/members)
    console.log('\n--- Test 5: Add Project Member (POST /api/projects/:id/members) ---');
    const addMemberRes = await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: authHeadersA,
      body: JSON.stringify({ userId: userB._id }),
    });

    assert(
      addMemberRes.status === 200 &&
        addMemberRes.data.success &&
        addMemberRes.data.project.members.some(
          (m) => (m._id || m) === userB._id
        ),
      'User B added to project members successfully'
    );

    // Now User B should be able to view project details
    const memberAccessRes = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: authHeadersB,
    });
    assert(
      memberAccessRes.status === 200 && memberAccessRes.data.success,
      'Added member User B can access project details'
    );

    // Test 6: Reject Duplicate Member (POST /api/projects/:id/members)
    console.log('\n--- Test 6: Reject Duplicate Member ---');
    const dupMemberRes = await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: authHeadersA,
      body: JSON.stringify({ userId: userB._id }),
    });

    assert(
      dupMemberRes.status === 400 && !dupMemberRes.data.success,
      'Duplicate member addition rejected with HTTP 400'
    );

    // Test 7: Remove Project Member (DELETE /api/projects/:id/members/:userId)
    console.log('\n--- Test 7: Remove Project Member (DELETE /api/projects/:id/members/:userId) ---');
    const removeMemberRes = await request(
      `/projects/${projectId}/members/${userB._id}`,
      {
        method: 'DELETE',
        headers: authHeadersA,
      }
    );

    assert(
      removeMemberRes.status === 200 &&
        removeMemberRes.data.success &&
        !removeMemberRes.data.project.members.some(
          (m) => (m._id || m) === userB._id
        ),
      'User B removed from project members successfully'
    );

    // Test 7b: Project owner cannot remove themselves
    const removeOwnerRes = await request(
      `/projects/${projectId}/members/${userA._id}`,
      {
        method: 'DELETE',
        headers: authHeadersA,
      }
    );
    assert(
      removeOwnerRes.status === 400 && !removeOwnerRes.data.success,
      'Project owner self-removal rejected with HTTP 400'
    );

    // Test 8: Reject Unauthorized Project Update (Non-Owner)
    console.log('\n--- Test 8: Reject Unauthorized Update by Non-Owner ---');
    const nonOwnerUpdateRes = await request(`/projects/${projectId}`, {
      method: 'PUT',
      headers: authHeadersC,
      body: JSON.stringify({ name: 'Hacked Project Name' }),
    });

    assert(
      nonOwnerUpdateRes.status === 403,
      'Unauthorized project update rejected with HTTP 403 Forbidden'
    );

    // Test 9: Reject Unauthorized Project Access (Unrelated User)
    console.log('\n--- Test 9: Reject Unauthorized Project Access (Unrelated User) ---');
    const unauthorizedAccessRes = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: authHeadersC,
    });

    assert(
      unauthorizedAccessRes.status === 403,
      'Unrelated user C access to project details rejected with HTTP 403'
    );

    // Test 10: Delete Project (DELETE /api/projects/:id)
    console.log('\n--- Test 10: Delete Project (DELETE /api/projects/:id) ---');
    // First verify non-owner cannot delete
    const nonOwnerDeleteRes = await request(`/projects/${projectId}`, {
      method: 'DELETE',
      headers: authHeadersC,
    });
    assert(
      nonOwnerDeleteRes.status === 403,
      'Non-owner project deletion rejected with HTTP 403'
    );

    // Owner deletes project
    const deleteRes = await request(`/projects/${projectId}`, {
      method: 'DELETE',
      headers: authHeadersA,
    });
    assert(
      deleteRes.status === 200 && deleteRes.data.success,
      'Project deleted successfully by owner with HTTP 200'
    );

    // Verify project no longer exists
    const getDeletedRes = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: authHeadersA,
    });
    assert(
      getDeletedRes.status === 404,
      'Deleted project returns HTTP 404 Not Found'
    );

    // Test 11: MongoDB Direct Record Verification
    console.log('\n--- Test 11: Verify MongoDB Records Directly ---');
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
    await mongoose.connect(mongoUri);
    const db = mongoose.connection.db;

    // Check project collection exists and can query
    const projectsCount = await db.collection('projects').countDocuments();
    const usersCount = await db.collection('users').countDocuments();
    assert(
      usersCount >= 3,
      `MongoDB contains registered users (count: ${usersCount})`
    );
    assert(
      typeof projectsCount === 'number',
      `MongoDB projects collection accessible (count: ${projectsCount})`
    );

    await mongoose.disconnect();

    console.log('\n=====================================================');
    console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
    console.log('=====================================================');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Unexpected test error:', err);
    process.exit(1);
  }
}

runTests();
