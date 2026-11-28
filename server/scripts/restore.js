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

const restoreDatabase = async () => {
  const targetDir = process.argv[2];
  if (!targetDir) {
    console.error('❌ Please specify the backup directory to restore from.');
    console.log('Usage: node server/scripts/restore.js <path-to-backup-dir>');
    process.exit(1);
  }

  const resolvedDir = path.resolve(process.cwd(), targetDir);
  if (!fs.existsSync(resolvedDir)) {
    console.error(`❌ Backup directory does not exist: ${resolvedDir}`);
    process.exit(1);
  }

  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codealpha_pm';
  console.log(`♻️  Starting database restore from: ${resolvedDir}`);

  try {
    await mongoose.connect(mongoURI);
    console.log(`Connected to MongoDB.`);

    const files = fs.readdirSync(resolvedDir).filter((f) => f.endsWith('.json') && f !== 'metadata.json');

    for (const file of files) {
      const modelName = path.basename(file, '.json');
      const model = models[modelName];
      if (!model) {
        console.warn(`  ⚠️ Unknown model ${modelName}, skipping.`);
        continue;
      }

      const content = fs.readFileSync(path.join(resolvedDir, file), 'utf8');
      const docs = JSON.parse(content);

      if (docs.length === 0) {
        console.log(`  - ${modelName}: 0 documents, skipped.`);
        continue;
      }

      // Restore documents using insertMany with ordered: false to skip duplicates
      let inserted = 0;
      for (const doc of docs) {
        try {
          await model.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
          inserted++;
        } catch (err) {
          console.warn(`    ⚠️ Failed to restore doc in ${modelName}: ${err.message}`);
        }
      }
      console.log(`  ✓ ${modelName}: ${inserted}/${docs.length} documents restored/updated`);
    }

    console.log(`\n✅ Database restore completed successfully.`);
  } catch (err) {
    console.error(`❌ Restore failed: ${err.message}`);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

restoreDatabase();
