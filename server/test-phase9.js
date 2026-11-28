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
  console.log('🧪 STARTING PHASE 9 TASK COMMENTS & COMMUNICATION');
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
    // User C: Project Member (Charlie)
    // User D: Unrelated User (David)
    const userAData = {
      fullName: 'Alice Manager',
      username: `al9_${timestamp}`,
      email: `al9_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Project Lead',
    };
    const userBData = {
      fullName: 'Bob Engineer',
      username: `bo9_${timestamp}`,
      email: `bo9_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'Software Engineer',
    };
    const userCData = {
      fullName: 'Charlie Tester',
      username: `ch9_${timestamp}`,
      email: `ch9_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'QA Specialist',
    };
    const userDData = {
      fullName: 'David External',
      username: `da9_${timestamp}`,
      email: `da9_${timestamp}@test.com`,
      password: 'Password123!',
      role: 'External Consultant',
    };

    console.log('--- Registering Test Users for Phase 9 ---');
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

    console.log('\n--- Setting up Project and Task ---');
    // Alice creates a project
    const projRes = await request('/projects', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        name: `Sprint Platform ${timestamp}`,
        description: 'Sprint comments test project',
      }),
    });
    assert(projRes.status === 201, 'Project created by Alice');
    const projectId = projRes.data.project._id || projRes.data.project.id;

    // Alice adds Bob and Charlie as members
    const addBob = await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userB._id || userB.id }),
    });
    const addCharlie = await request(`/projects/${projectId}/members`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ userId: userC._id || userC.id }),
    });
    assert(addBob.status === 200, 'Bob added to project members');
    assert(addCharlie.status === 200, 'Charlie added to project members');

    // Alice creates a task
    const taskRes = await request('/tasks', {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        title: `Implement OAuth Security ${timestamp}`,
        project: projectId,
        priority: 'high',
        status: 'in_progress',
        assignedTo: userB._id || userB.id,
      }),
    });
    assert(taskRes.status === 201, 'Sprint task created successfully');
    const taskId = taskRes.data.task._id || taskRes.data.task.id;

    console.log('\n--- Test 1: Add a Comment Successfully ---');
    const addCommentRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({
        content: 'I have started the OAuth workflow implementation.',
      }),
    });
    assert(addCommentRes.status === 201, 'Comment posted by Member Bob with HTTP 201');
    assert(addCommentRes.data.comment?.content === 'I have started the OAuth workflow implementation.', 'Comment content matches payload');
    assert(Boolean(addCommentRes.data.comment?.author?.fullName), 'Comment author is populated with name');
    assert(addCommentRes.data.comment?.author?._id === (userB._id || userB.id), 'Comment author ID matches Bob');
    const bobsCommentId = addCommentRes.data.comment._id;

    console.log('\n--- Test 2: Fetch Comments for a Task ---');
    // Owner Alice posts a second comment
    const aliceCommentRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        content: 'Great update Bob, please ensure token refresh is handled.',
      }),
    });
    assert(aliceCommentRes.status === 201, 'Owner Alice posted a second comment');
    const alicesCommentId = aliceCommentRes.data.comment._id;

    // Retrieve comments for the task
    const getCommentsRes = await request(`/tasks/${taskId}/comments`, {
      method: 'GET',
      headers: headersC, // Charlie (fellow member) fetches comments
    });
    assert(getCommentsRes.status === 200, 'Member Charlie fetched task comments (HTTP 200)');
    assert(Array.isArray(getCommentsRes.data.comments), 'Comments returned as an array');
    assert(getCommentsRes.data.comments.length >= 2, 'At least 2 comments returned');
    // Verify sorting: newest first (Alice posted after Bob)
    const firstComment = getCommentsRes.data.comments[0];
    assert(
      firstComment._id === alicesCommentId,
      'Comments sorted by newest first (Alice comment is first)'
    );
    assert(
      Boolean(firstComment.author && firstComment.author.username),
      'Comment author includes username'
    );

    console.log('\n--- Test 3: Reject Empty or Whitespace Comment ---');
    const emptyCommentRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({ content: '' }),
    });
    assert(emptyCommentRes.status === 400, 'Empty comment rejected with HTTP 400');

    const whitespaceCommentRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({ content: '     ' }),
    });
    assert(whitespaceCommentRes.status === 400, 'Whitespace comment rejected with HTTP 400');

    console.log('\n--- Test 4: Reject User Who is Not a Project Member ---');
    const unauthAddRes = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersD, // David is unrelated
      body: JSON.stringify({ content: 'Unauthorized comment attempt' }),
    });
    assert(unauthAddRes.status === 403, 'Non-member David adding comment rejected with HTTP 403');

    const unauthGetRes = await request(`/tasks/${taskId}/comments`, {
      method: 'GET',
      headers: headersD,
    });
    assert(unauthGetRes.status === 403, 'Non-member David viewing comments rejected with HTTP 403');

    console.log('\n--- Test 5: Allow Comment Author to Edit ---');
    const editRes = await request(`/comments/${bobsCommentId}`, {
      method: 'PUT',
      headers: headersB, // Bob edits his own comment
      body: JSON.stringify({
        content: 'I have started the OAuth workflow and completed unit tests.',
      }),
    });
    assert(editRes.status === 200, 'Author Bob successfully edited his comment (HTTP 200)');
    assert(
      editRes.data.comment?.content ===
        'I have started the OAuth workflow and completed unit tests.',
      'Updated comment content reflected in response'
    );

    console.log('\n--- Test 6: Reject Another Member Editing Someone Else Comment ---');
    const unauthEditRes = await request(`/comments/${bobsCommentId}`, {
      method: 'PUT',
      headers: headersC, // Charlie tries to edit Bob's comment
      body: JSON.stringify({ content: 'Hacked by Charlie' }),
    });
    assert(unauthEditRes.status === 403, 'Charlie editing Bob comment rejected with HTTP 403');

    const ownerEditOthersRes = await request(`/comments/${bobsCommentId}`, {
      method: 'PUT',
      headers: headersA, // Alice (owner) tries to edit Bob's comment text
      body: JSON.stringify({ content: 'Owner edited Bob comment' }),
    });
    assert(ownerEditOthersRes.status === 403, 'Owner editing member comment rejected with HTTP 403 (author only)');

    console.log('\n--- Test 7: Allow Author to Delete Their Own Comment ---');
    // Bob adds a temporary comment to delete
    const tempComment = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersB,
      body: JSON.stringify({ content: 'Temporary note to delete.' }),
    });
    assert(tempComment.status === 201, 'Bob created temporary comment');
    const tempCommentId = tempComment.data.comment._id;

    const deleteTempRes = await request(`/comments/${tempCommentId}`, {
      method: 'DELETE',
      headers: headersB, // Bob deletes his own comment
    });
    assert(deleteTempRes.status === 200, 'Author Bob deleted his comment with HTTP 200');

    // Verify it is gone
    const checkDeletedRes = await request(`/comments/${tempCommentId}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert(checkDeletedRes.status === 404, 'Deleted comment returns HTTP 404 on subsequent request');

    console.log('\n--- Test 8: Allow Project Owner to Delete Another Member Comment ---');
    // Charlie adds a comment
    const charlieComment = await request(`/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: headersC,
      body: JSON.stringify({ content: 'Comment by Charlie for moderation test.' }),
    });
    assert(charlieComment.status === 201, 'Charlie posted comment');
    const charlieCommentId = charlieComment.data.comment._id;

    // Bob (regular member) cannot delete Charlie's comment
    const memberDeleteOtherRes = await request(`/comments/${charlieCommentId}`, {
      method: 'DELETE',
      headers: headersB,
    });
    assert(memberDeleteOtherRes.status === 403, 'Bob deleting Charlie comment rejected with HTTP 403');

    // Alice (project owner) CAN delete Charlie's comment
    const ownerDeleteOtherRes = await request(`/comments/${charlieCommentId}`, {
      method: 'DELETE',
      headers: headersA,
    });
    assert(ownerDeleteOtherRes.status === 200, 'Project Owner Alice deleted Charlie comment with HTTP 200');

    console.log('\n--- Test 9: Reject Unauthorized External User on Edit & Delete ---');
    const externalEditRes = await request(`/comments/${alicesCommentId}`, {
      method: 'PUT',
      headers: headersD,
      body: JSON.stringify({ content: 'External edit attempt' }),
    });
    assert(externalEditRes.status === 403, 'External user editing comment rejected with HTTP 403');

    const externalDeleteRes = await request(`/comments/${alicesCommentId}`, {
      method: 'DELETE',
      headers: headersD,
    });
    assert(externalDeleteRes.status === 403, 'External user deleting comment rejected with HTTP 403');

    console.log('\n--- Test 10: Verify Comments Remain Saved in MongoDB ---');
    // Connect directly to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
    await mongoose.connect(mongoUri);
    const dbComments = await mongoose.connection.db
      .collection('comments')
      .find({ task: new mongoose.Types.ObjectId(taskId) })
      .toArray();

    assert(dbComments.length > 0, `MongoDB contains ${dbComments.length} comments for the task`);
    const mongoBobComment = dbComments.find((c) => c._id.toString() === bobsCommentId.toString());
    assert(Boolean(mongoBobComment), 'Bobs updated comment exists in MongoDB');
    assert(
      mongoBobComment?.content ===
        'I have started the OAuth workflow and completed unit tests.',
      'Persisted content in MongoDB matches updated text'
    );
    assert(Boolean(mongoBobComment?.task), 'Task reference persisted in MongoDB');
    assert(Boolean(mongoBobComment?.project), 'Project reference persisted in MongoDB');
    assert(Boolean(mongoBobComment?.author), 'Author reference persisted in MongoDB');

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
