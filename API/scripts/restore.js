'use strict';

/**
 * Encrypted Full Data Restore & Verification Script
 *
 * Usage:
 *   Verify integrity without modifying DB:
 *     node scripts/restore.js --file="../backups/remess-backup-....remessbak" --password="..." --verify-only
 *
 *   Restore into MongoDB (drops existing collections first when --confirm-drop is passed):
 *     node scripts/restore.js --file="../backups/remess-backup-....remessbak" --password="..." --confirm-drop
 *
 *   Restore into a different/online MongoDB URI + restore config files:
 *     node scripts/restore.js --file="..." --password="..." --uri="mongodb+srv://..." --confirm-drop --include-config
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { EJSON } = require('bson');

const API_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(API_DIR, '..');

require('dotenv').config({ path: path.join(API_DIR, '.env') });

const MAGIC_HEADER = Buffer.from('REMESSBAK1', 'utf8');
const SALT_LEN = 32;
const IV_LEN = 12;
const TAG_LEN = 16;

function parseArgs(argv) {
  const args = {};
  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        args[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        args[arg.slice(2)] = true;
      }
    }
  }
  return args;
}

function findLatestBackup() {
  const backupDir = path.join(ROOT_DIR, 'backups');
  if (!fs.existsSync(backupDir)) return null;
  const files = fs
    .readdirSync(backupDir)
    .filter((f) => f.endsWith('.remessbak'))
    .sort()
    .reverse();
  return files.length ? path.join(backupDir, files[0]) : null;
}

function decryptBuffer(encBuffer, password) {
  const minLen = MAGIC_HEADER.length + SALT_LEN + IV_LEN + TAG_LEN;
  if (encBuffer.length < minLen) {
    throw new Error('Backup file is corrupted or truncated.');
  }

  const header = encBuffer.subarray(0, MAGIC_HEADER.length);
  if (!header.equals(MAGIC_HEADER)) {
    throw new Error('Invalid backup file format (bad header).');
  }

  let offset = MAGIC_HEADER.length;
  const salt = encBuffer.subarray(offset, offset + SALT_LEN);
  offset += SALT_LEN;
  const iv = encBuffer.subarray(offset, offset + IV_LEN);
  offset += IV_LEN;
  const authTag = encBuffer.subarray(offset, offset + TAG_LEN);
  offset += TAG_LEN;
  const ciphertext = encBuffer.subarray(offset);

  const key = crypto.scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    throw new Error('Decryption failed: wrong password or corrupted backup file.');
  }
}

async function runRestore() {
  const args = parseArgs(process.argv);
  const filePath = args.file ? path.resolve(args.file) : findLatestBackup();

  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error('Backup file not found. Pass --file=path/to/file.remessbak');
  }

  const password = args.password || process.env.BACKUP_PASSWORD;
  if (!password) {
    throw new Error('Password required. Pass --password="..." or set BACKUP_PASSWORD');
  }

  const encrypted = fs.readFileSync(filePath);
  const sha256 = crypto.createHash('sha256').update(encrypted).digest('hex');

  const metaPath = `${filePath}.meta.json`;
  if (fs.existsSync(metaPath)) {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.sha256 && meta.sha256 !== sha256) {
      throw new Error('SHA-256 checksum mismatch! Backup file may have been tampered with or corrupted.');
    }
  }

  console.log(`🔓 Decrypting ${path.basename(filePath)}...`);
  const compressed = decryptBuffer(encrypted, password);
  const jsonBuffer = zlib.gunzipSync(compressed);
  const parsedJson = JSON.parse(jsonBuffer.toString('utf8'));
  const payload = EJSON.deserialize(parsedJson, { relaxed: false });

  console.log(`✅ Decryption & integrity verified!`);
  console.log(`📅 Backup date : ${payload.createdAt}`);
  console.log(`🗄️  Source DB   : ${payload.databaseName}`);
  console.log(`📊 Documents   : ${payload.stats.totalDocuments} across ${payload.stats.collectionsCount} collections`);
  console.log(`📁 Disk files  : ${payload.diskUploads.length} upload(s), ${payload.configFiles.length} config file(s)`);

  if (args['verify-only']) {
    console.log('\n📋 Collection breakdown:');
    for (const [name, colData] of Object.entries(payload.collections)) {
      console.log(`   - ${name}: ${colData.documents.length}`);
    }
    console.log('\n✅ Verification complete (no database changes made).');
    return;
  }

  if (!args['confirm-drop']) {
    throw new Error('Refusing to overwrite database without --confirm-drop flag. Use --verify-only to inspect safely.');
  }

  const mongoUri = args.uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set. Pass --uri=... or configure API/.env');
  }

  console.log('\n🔌 Connecting to target MongoDB...');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;

  for (const [name, colData] of Object.entries(payload.collections)) {
    const exists = await db.listCollections({ name }).toArray();
    if (exists.length > 0) {
      await db.collection(name).drop();
    }

    if (colData.documents.length > 0) {
      await db.collection(name).insertMany(colData.documents, { ordered: false });
    }

    for (const idx of colData.indexes || []) {
      const { key, v, ns, ...opts } = idx;
      await db.collection(name).createIndex(key, opts).catch((err) => {
        console.warn(`⚠️ Index warning on ${name}.${idx.name}: ${err.message}`);
      });
    }
    console.log(`   ✔ Restored ${name}: ${colData.documents.length} documents`);
  }

  if (args['include-uploads'] !== false && payload.diskUploads.length > 0) {
    for (const f of payload.diskUploads) {
      const dest = path.join(API_DIR, f.path);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(f.contentBase64, 'base64'));
    }
    console.log(`   ✔ Restored ${payload.diskUploads.length} disk upload(s)`);
  }

  if (args['include-config'] && payload.configFiles.length > 0) {
    for (const f of payload.configFiles) {
      const dest = path.join(ROOT_DIR, f.path);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(f.contentBase64, 'base64'));
    }
    console.log(`   ✔ Restored ${payload.configFiles.length} config file(s)`);
  }

  await mongoose.disconnect();
  console.log('\n🎉 Full restore completed successfully!');
}

runRestore().catch(async (err) => {
  console.error('❌ Restore failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
