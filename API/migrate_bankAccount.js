'use strict';

/**
 * Migration Script: bankAccounts (Array) -> bankAccount (ObjectId)
 *
 * Run: node migrate_bankAccount.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ez_kra';

async function migrate() {
  console.log('Connecting to MongoDB:', MONGO_URI);
  await mongoose.connect(MONGO_URI);
  console.log('Connected.\n');

  const db = mongoose.connection.db;
  const col = db.collection('projects');

  const docs = await col.find({ bankAccounts: { $exists: true, $type: 'array' } }).toArray();
  console.log(`Found ${docs.length} project(s) to migrate.\n`);

  let migrated = 0;
  let skipped = 0;

  for (const doc of docs) {
    if (doc.bankAccount) { skipped++; continue; }

    const first = (doc.bankAccounts || [])[0] || null;
    if (doc.bankAccounts && doc.bankAccounts.length > 1) {
      console.log(`  WARN [${doc._id}] "${doc.nom}" has ${doc.bankAccounts.length} accounts, taking first.`);
    }

    await col.updateOne({ _id: doc._id }, { $set: { bankAccount: first }, $unset: { bankAccounts: '' } });
    migrated++;
    console.log(`  OK   [${doc._id}] "${doc.nom}" -> bankAccount: ${first || 'null'}`);
  }

  console.log(`\nDone. migrated=${migrated}, skipped=${skipped}`);
  await mongoose.disconnect();
}

migrate().catch(err => { console.error('FAILED:', err); process.exit(1); });
