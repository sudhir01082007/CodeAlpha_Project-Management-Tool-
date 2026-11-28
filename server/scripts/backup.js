import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import models from '../src/models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const backupDatabase = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
  const backupDir = path.resolve(__dirname, `../../backups/backup_${new Date().toISOString().replace(/[:.]/g, '-')}`);

  console.log(`📦 Starting database backup...`);
  console.log(`Target directory: ${backupDir}`);

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  try {
    await mongoose.connect(mongoURI);
    console.log(`Connected to MongoDB.`);

    const modelNames = Object.keys(models);
    const summary = {};

    for (const name of modelNames) {
      const model = models[name];
      if (!model || !model.find) continue;

      const docs = await model.find({}).lean();
      const filePath = path.join(backupDir, `${name}.json`);
      fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), 'utf8');
      summary[name] = docs.length;
      console.log(`  ✓ ${name}: ${docs.length} documents exported`);
    }

    const metadata = {
      timestamp: new Date().toISOString(),
      database: mongoose.connection.name,
      collections: summary,
    };
    fs.writeFileSync(path.join(backupDir, 'metadata.json'), JSON.stringify(metadata, null, 2), 'utf8');

    console.log(`\n✅ Database backup completed successfully at ${backupDir}`);
  } catch (err) {
    console.error(`❌ Backup failed: ${err.message}`);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

backupDatabase();
