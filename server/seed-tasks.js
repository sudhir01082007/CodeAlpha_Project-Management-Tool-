import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';

async function seedInitialTasks() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const users = await db.collection('users').find({}).toArray();
  const projects = await db.collection('projects').find({}).toArray();

  console.log(`Found ${users.length} users and ${projects.length} projects.`);

  if (projects.length > 0 && users.length > 0) {
    const tasksCol = db.collection('tasks');
    const existingCount = await tasksCol.countDocuments();

    if (existingCount <= 1) {
      console.log('Seeding demo sprint tasks into MongoDB...');
      const p1 = projects[0];
      const u1 = users[0];
      const u2 = users[1] || users[0];

      await tasksCol.insertMany([
        {
          title: 'Architect JWT Authentication Middleware',
          description: 'Implement stateless JWT token validation and secure route guards.',
          project: p1._id,
          assignedTo: u1._id,
          createdBy: u1._id,
          status: 'completed',
          priority: 'high',
          dueDate: new Date(Date.now() + 3 * 86400000),
          tags: ['Backend', 'Security'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          title: 'Design Kanban Sprint Board Interface',
          description: 'Build responsive 4-column drag/drop workflow board inspired by Linear and Asana.',
          project: p1._id,
          assignedTo: u2._id,
          createdBy: u1._id,
          status: 'in_progress',
          priority: 'urgent',
          dueDate: new Date(Date.now() + 5 * 86400000),
          tags: ['Frontend', 'UI/UX'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          title: 'Configure MongoDB Indexing & Connection Pooling',
          description: 'Optimize queries for projects and sprint deliverables with compound indexing.',
          project: p1._id,
          assignedTo: u1._id,
          createdBy: u1._id,
          status: 'todo',
          priority: 'medium',
          dueDate: new Date(Date.now() + 10 * 86400000),
          tags: ['Database', 'DevOps'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      console.log('Demo tasks seeded successfully.');
    }
  }

  await mongoose.disconnect();
}

seedInitialTasks().catch(console.error);
