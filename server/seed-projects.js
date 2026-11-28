import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';

async function seedInitialProjects() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const users = await db.collection('users').find({}).toArray();
  console.log(`Found ${users.length} users in database.`);

  const projectsCol = db.collection('projects');
  const existingCount = await projectsCol.countDocuments();
  console.log(`Existing projects: ${existingCount}`);

  if (users.length > 0) {
    const owner = users[0];
    const memberIds = users.slice(0, 3).map((u) => u._id);

    // If no projects exist, seed 2 high quality sample projects for immediate user enjoyment
    if (existingCount === 0) {
      console.log('Seeding initial project records for live UI demo...');
      await projectsCol.insertMany([
        {
          name: 'Next-Gen Mobile App Client',
          description: 'Cross-platform React Native client with biometric authentication and offline caching.',
          owner: owner._id,
          members: memberIds,
          status: 'active',
          priority: 'high',
          category: 'Mobile UX',
          startDate: new Date(),
          dueDate: new Date(Date.now() + 25 * 86400000),
          color: '#6366f1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          name: 'Cloud Platform Architecture',
          description: 'Kubernetes cluster deployment, ingress routing, Prometheus metrics, and automated CI/CD pipeline.',
          owner: owner._id,
          members: memberIds,
          status: 'planning',
          priority: 'medium',
          category: 'DevOps / Cloud',
          startDate: new Date(),
          dueDate: new Date(Date.now() + 45 * 86400000),
          color: '#06b6d4',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      console.log('Seeded 2 projects successfully.');
    }
  }

  await mongoose.disconnect();
}

seedInitialProjects().catch(console.error);
