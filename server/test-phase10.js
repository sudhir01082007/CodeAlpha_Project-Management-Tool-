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
  console.log('🧪 STARTING PHASE 10 NOTIFICATIONS SYSTEM VERIFICATION');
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
    // User A: Project Owner (Alice)
    // User B: Project Member (Bob)
    // User C: Unrelated User (Charlie)
    const userAData = {
      fullName: 'Alice Lead',
      username: `al10_${timestamp}`,
      email: `al10_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Lead',
    };
    const userBData = {
      fullName: 'Bob Dev',
      username: `bo10_${timestamp}`,
      email: `bo10_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Frontend Dev',
    };
    const userCData = {
      fullName: 'Charlie Unrelated',
      username: `ch10_${timestamp}`,
      email: `ch10_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'QA Engineer',
    };

    console.log('--- Registering Users for Phase 10 ---');
    const regA = await request('/auth/register', { method: 'POST', body: JSON.stringify(userAData) });
    const regB = await request('/auth/register', { method: 'POST', body: JSON.stringify(userBData) });
    const regC = await request('/auth/register', { method: 'POST', body: JSON.stringify(userCData) });

    assert(regA.status === 201, 'Owner Alice registered');
    assert(regB.status === 201, 'Member Bob registered');
    assert(regC.status === 201, 'Unrelated Charlie registered');

    const tokenA = regA.data.token;
    const userA = regA.data.user;
    const tokenB = regB.data.token;
    const userB = regB.data.user;
    const tokenC = regC.data.token;
    const userC = regC.data.user;

    const headersA = { Authorization: `Bearer ${tokenA}` };
    const headersB = { Authorization: `Bearer ${tokenB}` };
    const headersC = { Authorization: `Bearer ${tokenC}` };

    console.log('\n--- Test 1: Automatically Notify on Project Invitation & Direct Addition ---');
    // Alice creates project
    const projRes = await request('/projects', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        name: `Sprint Notifications ${timestamp}`,
        description: 'Testing automatic notifications',
      }),
    });
    assert(projRes.status === 201, 'Project created by Alice');
    const projectId = projRes.data.project._id || projRes.data.project.id;

    // Alice invites Bob
    const inviteRes = await request(`/projects/${projectId}/invitations`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userB._id || userB.id }),
    });
    assert(inviteRes.status === 201, 'Alice invited Bob to project');

    // Bob checks his notifications
    const bobNotif1 = await request('/notifications', { method: 'GET', headers: headersB });
    assert(bobNotif1.status === 200, 'Bob retrieves notifications (HTTP 200)');
    assert(bobNotif1.data.notifications.length === 1, 'Bob received 1 notification for project invitation');
    assert(bobNotif1.data.notifications[0].type === 'project_invitation', 'Notification type is project_invitation');
    assert(bobNotif1.data.notifications[0].isRead === false, 'Notification is initially unread');

    // Rule check: Alice (sender) should NOT receive a notification for her own invite action
    const aliceNotif1 = await request('/notifications', { method: 'GET', headers: headersA });
    assert(aliceNotif1.data.notifications.length === 0, 'Alice has 0 notifications (sender does not notify self)');

    // Bob accepts invitation
    const invitationId = inviteRes.data.invitation._id;
    const acceptRes = await request(`/projects/invitations/${invitationId}/accept`, {
      method: 'POST',
      headers: headersB,
    });
    assert(acceptRes.status === 200, 'Bob accepted project invitation');

    // Alice should now be notified that Bob joined project
    const aliceNotif2 = await request('/notifications', { method: 'GET', headers: headersA });
    assert(aliceNotif2.data.notifications.length === 1, 'Alice received notification that Bob joined');
    assert(aliceNotif2.data.notifications[0].type === 'member_added', 'Notification type is member_added');

    console.log('\n--- Test 2: Automatically Notify Task Assignee ---');
    // Alice creates task and assigns to Bob
    const taskRes = await request('/tasks', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        title: `Design Push Notifications ${timestamp}`,
        project: projectId,
        priority: 'high',
        status: 'todo',
        assignedTo: userB._id || userB.id,
      }),
    });
    assert(taskRes.status === 201, 'Task created and assigned to Bob');
    const taskId = taskRes.data.task._id || taskRes.data.task.id;

    // Bob checks notifications
    const bobNotif2 = await request('/notifications', { method: 'GET', headers: headersB });
    assert(bobNotif2.data.notifications.length === 2, 'Bob now has 2 notifications (invite + task assignment)');
    const assignmentNotif = bobNotif2.data.notifications.find((n) => n.type === 'task_assigned');
    assert(Boolean(assignmentNotif), 'Bob received task_assigned notification');
    assert(
      assignmentNotif?.message.includes('Design Push Notifications'),
      'Task assignment message includes task title'
    );
    const notifIdToTest = assignmentNotif._id;

    console.log('\n--- Test 3: Automatically Notify on Comment ---');
    // Alice posts a comment on the task
    const commentRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        content: 'Please prioritize this notification task for the sprint.',
      }),
    });
    assert(commentRes.status === 201, 'Alice posted comment on task');

    // Bob (assignee) should be notified about the comment
    const bobNotif3 = await request('/notifications', { method: 'GET', headers: headersB });
    assert(bobNotif3.data.notifications.length === 3, 'Bob now has 3 notifications (includes comment)');
    const commentNotif = bobNotif3.data.notifications.find((n) => n.type === 'task_comment');
    assert(Boolean(commentNotif), 'Bob received task_comment notification');

    // Alice should NOT be notified of her own comment
    const aliceNotif3 = await request('/notifications', { method: 'GET', headers: headersA });
    assert(aliceNotif3.data.notifications.length === 1, 'Alice still has 1 notification (not notified of own comment)');

    console.log('\n--- Test 4: Verify Unread Notification Count ---');
    const unreadRes = await request('/notifications/unread-count', {
      method: 'GET',
      headers: headersB,
    });
    assert(unreadRes.status === 200, 'Unread count endpoint returns HTTP 200');
    assert(unreadRes.data.unreadCount === 3, 'Bob has exactly 3 unread notifications');

    console.log('\n--- Test 5: Mark One Notification as Read ---');
    const markOneRes = await request(`/notifications/${notifIdToTest}/read`, {
      method: 'PUT',
      headers: headersB,
    });
    assert(markOneRes.status === 200, 'Mark one notification as read returns HTTP 200');
    assert(markOneRes.data.notification?.isRead === true, 'Notification isRead changed to true');

    // Verify unread count decreased to 2
    const unreadAfterOne = await request('/notifications/unread-count', {
      method: 'GET',
      headers: headersB,
    });
    assert(unreadAfterOne.data.unreadCount === 2, 'Unread count successfully reduced to 2');

    console.log('\n--- Test 6: Reject Access to Another User Notification ---');
    // Charlie tries to mark Bob's notification as read
    const unauthMarkRes = await request(`/notifications/${notifIdToTest}/read`, {
      method: 'PUT',
      headers: headersC, // Charlie
    });
    assert(unauthMarkRes.status === 403, 'Charlie cannot mark Bob notification as read (HTTP 403)');

    // Charlie tries to delete Bob's notification
    const unauthDeleteRes = await request(`/notifications/${notifIdToTest}`, {
      method: 'DELETE',
      headers: headersC, // Charlie
    });
    assert(unauthDeleteRes.status === 403, 'Charlie cannot delete Bob notification (HTTP 403)');

    console.log('\n--- Test 7: Mark All Notifications as Read ---');
    const markAllRes = await request('/notifications/read-all', {
      method: 'PUT',
      headers: headersB,
    });
    assert(markAllRes.status === 200, 'Mark all as read returns HTTP 200');

    // Verify unread count is 0
    const unreadAfterAll = await request('/notifications/unread-count', {
      method: 'GET',
      headers: headersB,
    });
    assert(unreadAfterAll.data.unreadCount === 0, 'Unread count is now 0 after mark-all');

    console.log('\n--- Test 8: Delete a Notification ---');
    const deleteRes = await request(`/notifications/${notifIdToTest}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert(deleteRes.status === 200, 'Delete notification returns HTTP 200');

    // Confirm it was removed from list
    const bobNotifAfterDelete = await request('/notifications', { method: 'GET', headers: headersB });
    assert(bobNotifAfterDelete.data.notifications.length === 2, 'Bob now has 2 notifications remaining');
    assert(
      !bobNotifAfterDelete.data.notifications.some((n) => n._id === notifIdToTest),
      'Deleted notification no longer appears in user notifications'
    );

    console.log('\n--- Test 9: Verify Notifications Persist in MongoDB Directly ---');
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
    await mongoose.connect(mongoUri);

    const dbNotifs = await mongoose.connection.db
      .collection('notifications')
      .find({ recipient: new mongoose.Types.ObjectId(userB._id || userB.id) })
      .toArray();

    assert(dbNotifs.length === 2, `MongoDB directly confirms 2 notifications stored for Bob`);
    assert(dbNotifs.every((n) => n.isRead === true), 'Persisted records confirm all marked as read');
    assert(Boolean(dbNotifs[0].sender), 'Persisted record has sender reference');
    assert(Boolean(dbNotifs[0].project), 'Persisted record has project reference');

    await mongoose.disconnect();
    console.log('✅ Direct MongoDB check completed successfully');

  } catch (error) {
    console.error('Fatal test error:', error);
    failed++;
  }

  console.log('\n=====================================================');
  console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('=====================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
