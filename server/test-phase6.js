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
  console.log('🧪 STARTING PHASE 6 COLLABORATION & INVITATION TESTS');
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

    // 1. Create 3 test users: Owner, Invitee A, Invitee B, Unrelated User
    const ownerData = {
      fullName: 'Owner Lead',
      username: `owner_${timestamp}`,
      email: `owner_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Lead',
    };
    const inviteeAData = {
      fullName: 'Invitee Alice',
      username: `alice_${timestamp}`,
      email: `alice_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Frontend Dev',
    };
    const inviteeBData = {
      fullName: 'Invitee Bob',
      username: `bob_${timestamp}`,
      email: `bob_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Backend Dev',
    };
    const unrelatedData = {
      fullName: 'Unrelated Dan',
      username: `dan_${timestamp}`,
      email: `dan_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Designer',
    };

    console.log('--- Registering Test Users ---');
    const regOwner = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(ownerData),
    });
    const regInviteeA = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(inviteeAData),
    });
    const regInviteeB = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(inviteeBData),
    });
    const regUnrelated = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(unrelatedData),
    });

    assert(regOwner.status === 201, 'Owner registered');
    assert(regInviteeA.status === 201, 'Invitee Alice registered');
    assert(regInviteeB.status === 201, 'Invitee Bob registered');
    assert(regUnrelated.status === 201, 'Unrelated Dan registered');

    const tokenOwner = regOwner.data.token;
    const userOwner = regOwner.data.user;
    const tokenInviteeA = regInviteeA.data.token;
    const userInviteeA = regInviteeA.data.user;
    const tokenInviteeB = regInviteeB.data.token;
    const userInviteeB = regInviteeB.data.user;
    const tokenUnrelated = regUnrelated.data.token;
    const userUnrelated = regUnrelated.data.user;

    const headersOwner = { Authorization: `Bearer ${tokenOwner}` };
    const headersInviteeA = { Authorization: `Bearer ${tokenInviteeA}` };
    const headersInviteeB = { Authorization: `Bearer ${tokenInviteeB}` };
    const headersUnrelated = { Authorization: `Bearer ${tokenUnrelated}` };

    // 2. Owner creates a project
    console.log('\n--- Creating Project for Invitation Testing ---');
    const createProjectRes = await request('/projects', {
      method: 'POST',
      headers: headersOwner,
      body: JSON.stringify({
        name: `Collaboration Project ${timestamp}`,
        description: 'Test project for Phase 6 member invitation flow',
        category: 'Full Stack App',
      }),
    });
    assert(createProjectRes.status === 201, 'Owner created project');
    const projectId = createProjectRes.data.project._id;

    // Test 1: Project owner can invite a registered user
    console.log('\n--- Test 1: Owner Invites Registered User ---');
    const inviteRes = await request(`/projects/${projectId}/invitations`, {
      method: 'POST',
      headers: headersOwner,
      body: JSON.stringify({ userId: userInviteeA._id }),
    });

    assert(
      inviteRes.status === 201 &&
        inviteRes.data.success &&
        inviteRes.data.invitation.status === 'pending',
      'Owner successfully sent project invitation to Alice (201 Created)'
    );
    const invitationAId = inviteRes.data.invitation._id;

    // Verify user is NOT yet in project members
    const getProjectPreAccept = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: headersOwner,
    });
    const isMemberPreAccept = getProjectPreAccept.data.project.members.some(
      (m) => (m._id || m) === userInviteeA._id
    );
    assert(
      !isMemberPreAccept,
      'Invited user is NOT added to project members before acceptance'
    );

    // Test 2: Duplicate pending invitations are rejected
    console.log('\n--- Test 2: Reject Duplicate Pending Invitation ---');
    const dupInviteRes = await request(`/projects/${projectId}/invitations`, {
      method: 'POST',
      headers: headersOwner,
      body: JSON.stringify({ userId: userInviteeA._id }),
    });

    assert(
      dupInviteRes.status === 400 && !dupInviteRes.data.success,
      'Duplicate pending invitation rejected with HTTP 400'
    );

    // Test 3: Invited user can view pending invitations
    console.log('\n--- Test 3: Invited User Views Pending Invitations ---');
    const getInvitesRes = await request('/projects/invitations', {
      method: 'GET',
      headers: headersInviteeA,
    });

    assert(
      getInvitesRes.status === 200 &&
        getInvitesRes.data.success &&
        getInvitesRes.data.invitations.some((inv) => inv._id === invitationAId),
      'Invited user Alice sees pending invitation in list'
    );

    // Test 7: Unrelated users cannot accept invitations
    console.log('\n--- Test 7: Unrelated User Cannot Accept Invitation ---');
    const unauthorizedAcceptRes = await request(
      `/projects/invitations/${invitationAId}/accept`,
      {
        method: 'POST',
        headers: headersUnrelated,
      }
    );

    assert(
      unauthorizedAcceptRes.status === 403,
      'Unrelated user Dan cannot accept Alice invitation (HTTP 403)'
    );

    // Test 4: Invited user can accept an invitation
    console.log('\n--- Test 4: Invited User Accepts Invitation ---');
    const acceptRes = await request(
      `/projects/invitations/${invitationAId}/accept`,
      {
        method: 'POST',
        headers: headersInviteeA,
      }
    );

    assert(
      acceptRes.status === 200 &&
        acceptRes.data.success &&
        acceptRes.data.invitation.status === 'accepted',
      'Alice successfully accepted invitation (HTTP 200)'
    );

    // Test 5: Accepted user becomes a project member
    console.log('\n--- Test 5: Accepted User Becomes Project Member ---');
    const getProjectPostAccept = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: headersInviteeA,
    });

    assert(
      getProjectPostAccept.status === 200 &&
        getProjectPostAccept.data.project.members.some(
          (m) => (m._id || m) === userInviteeA._id
        ),
      'Alice is now an active member and can access project details'
    );

    // Test 6: Invited user can reject an invitation
    console.log('\n--- Test 6: Invited User Can Reject Invitation ---');
    // Owner invites Bob
    const inviteBobRes = await request(`/projects/${projectId}/invitations`, {
      method: 'POST',
      headers: headersOwner,
      body: JSON.stringify({ userId: userInviteeB._id }),
    });
    assert(inviteBobRes.status === 201, 'Owner sent invitation to Bob');
    const invitationBId = inviteBobRes.data.invitation._id;

    // Bob rejects invitation
    const rejectBobRes = await request(
      `/projects/invitations/${invitationBId}/reject`,
      {
        method: 'POST',
        headers: headersInviteeB,
      }
    );

    assert(
      rejectBobRes.status === 200 &&
        rejectBobRes.data.success &&
        rejectBobRes.data.invitation.status === 'rejected',
      'Bob successfully rejected invitation'
    );

    // Bob cannot access project
    const bobAccessRes = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: headersInviteeB,
    });
    assert(
      bobAccessRes.status === 403,
      'Rejected user Bob is NOT a member and cannot access project (HTTP 403)'
    );

    // Test 8: Removed members lose project access
    console.log('\n--- Test 8: Removed Members Lose Project Access ---');
    // Remove Alice
    const removeAliceRes = await request(
      `/projects/${projectId}/members/${userInviteeA._id}`,
      {
        method: 'DELETE',
        headers: headersOwner,
      }
    );
    assert(removeAliceRes.status === 200, 'Owner removed Alice from project');

    // Alice tries to access project
    const alicePostRemoveAccess = await request(`/projects/${projectId}`, {
      method: 'GET',
      headers: headersInviteeA,
    });

    assert(
      alicePostRemoveAccess.status === 403,
      'Removed member Alice immediately loses project access (HTTP 403)'
    );

    // Test 9: Team Directory project membership information
    console.log('\n--- Test 9: Team Directory Includes Project Membership ---');
    const teamRes = await request('/users', {
      method: 'GET',
      headers: headersOwner,
    });

    const ownerInTeam = teamRes.data.users.find(
      (u) => (u._id || u.id) === userOwner._id
    );
    assert(
      teamRes.status === 200 &&
        ownerInTeam &&
        typeof ownerInTeam.projectsCount === 'number' &&
        ownerInTeam.projectsCount >= 1,
      'Team Directory returns live user data with project membership information'
    );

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
