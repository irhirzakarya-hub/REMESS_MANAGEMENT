'use strict';

/**
 * Encrypted Full Data Backup Script (MongoDB + GridFS + Uploads + Configs)
 *
 * Usage:
 *   node scripts/backup.js
 *   node scripts/backup.js --password="MyStrongPassword"
 *   node scripts/backup.js --uri="mongodb+srv://..." --out="D:/safe-backups"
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

const MAGIC_HEADER = Buffer.from('REMESSBAK1', 'utf8'); // 10 bytes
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

function getTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

function collectDiskFiles(baseDir, relPaths) {
  const files = [];
  for (const rel of relPaths) {
    const abs = path.join(baseDir, rel);
    if (!fs.existsSync(abs)) continue;
    const stat = fs.statSync(abs);
    if (stat.isFile()) {
      files.push({
        path: rel.replace(/\\/g, '/'),
        size: stat.size,
        contentBase64: fs.readFileSync(abs).toString('base64'),
      });
    } else if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(abs)) {
        const subRel = path.join(rel, entry);
        files.push(...collectDiskFiles(baseDir, [subRel]));
      }
    }
  }
  return files;
}

function encryptBuffer(plainBuffer, password) {
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const key = crypto.scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBuffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([MAGIC_HEADER, salt, iv, authTag, encrypted]);
}

async function runBackup() {
  const args = parseArgs(process.argv);
  const mongoUri = args.uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set. Pass --uri=... or configure API/.env');
  }

  let password = args.password || process.env.BACKUP_PASSWORD;
  let generatedPassword = false;
  if (!password) {
    password = crypto.randomBytes(24).toString('base64url');
    generatedPassword = true;
  }

  const outDir = path.resolve(args.out || path.join(ROOT_DIR, 'backups'));
  fs.mkdirSync(outDir, { recursive: true });

  console.log('🔌 Connecting to MongoDB...');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const dbName = db.databaseName;

  const collectionsInfo = await db.listCollections().toArray();
  const collectionsData = {};
  const summary = {};
  let totalDocs = 0;

  for (const colInfo of collectionsInfo) {
    const name = colInfo.name;
    if (name.startsWith('system.')) continue;

    const col = db.collection(name);
    const docs = await col.find({}).toArray();
    const indexes = await col.indexes().catch(() => []);

    collectionsData[name] = {
      indexes: indexes.filter((idx) => idx.name !== '_id_'),
      documents: docs,
    };
    summary[name] = docs.length;
    totalDocs += docs.length;
  }

  const diskUploads = collectDiskFiles(API_DIR, ['uploads']);
  const configFiles = collectDiskFiles(ROOT_DIR, [
    'API/.env',
    'API/credentials.json',
    'frontend/.env',
  ]);

  const payload = {
    version: 1,
    createdAt: new Date().toISOString(),
    databaseName: dbName,
    stats: {
      collectionsCount: Object.keys(collectionsData).length,
      totalDocuments: totalDocs,
      diskUploadsCount: diskUploads.length,
      configFilesCount: configFiles.length,
    },
    collections: collectionsData,
    diskUploads,
    configFiles,
  };

  // EJSON (relaxed: false) preserves exact BSON types: ObjectId, Date, Binary (GridFS), Decimal128, etc.
  const ejsonString = EJSON.serialize(payload, { relaxed: false });
  const jsonBuffer = Buffer.from(JSON.stringify(ejsonString), 'utf8');
  const compressed = zlib.gzipSync(jsonBuffer, { level: 9 });
  const encrypted = encryptBuffer(compressed, password);
  const sha256 = crypto.createHash('sha256').update(encrypted).digest('hex');

  const filename = `remess-backup-${getTimestamp()}.remessbak`;
  const outPath = path.join(outDir, filename);
  fs.writeFileSync(outPath, encrypted);

  const metaPath = `${outPath}.meta.json`;
  fs.writeFileSync(
    metaPath,
    JSON.stringify(
      {
        file: filename,
        createdAt: payload.createdAt,
        databaseName: dbName,
        encryption: 'AES-256-GCM (scrypt N=16384,r=8,p=1)',
        sha256,
        encryptedSizeBytes: encrypted.length,
        uncompressedSizeBytes: jsonBuffer.length,
        stats: payload.stats,
        collections: summary,
      },
      null,
      2
    )
  );

  await mongoose.disconnect();

  // Retention policy: keep the N most recent backups (default: 14; pass --keep=0 to disable)
  const keepRaw = args.keep !== undefined ? args.keep : (process.env.BACKUP_KEEP_COUNT ?? '14');
  const keepCount = Math.max(0, parseInt(keepRaw, 10) || 0);
  let deletedCount = 0;
  if (keepCount > 0) {
    const existing = fs
      .readdirSync(outDir)
      .filter((f) => f.startsWith('remess-backup-') && f.endsWith('.remessbak'))
      .sort()
      .reverse();

    for (const oldFile of existing.slice(keepCount)) {
      const oldPath = path.join(outDir, oldFile);
      const oldMeta = `${oldPath}.meta.json`;
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      if (fs.existsSync(oldMeta)) fs.unlinkSync(oldMeta);
      deletedCount++;
    }
  }

  console.log('\n✅ Encrypted backup created successfully!');
  console.log(`📦 File      : ${outPath}`);
  console.log(`📄 Metadata  : ${metaPath}`);
  console.log(`🔒 Encryption: AES-256-GCM`);
  console.log(`📏 Size      : ${(encrypted.length / 1024).toFixed(2)} KB (compressed from ${(jsonBuffer.length / 1024).toFixed(2)} KB)`);
  console.log(`🔑 SHA-256   : ${sha256}`);
  console.log(`📊 Database  : ${dbName} (${totalDocs} documents across ${Object.keys(collectionsData).length} collections)`);
  console.log(`📁 Disk files: ${diskUploads.length} upload(s), ${configFiles.length} config file(s)`);
  if (keepCount > 0) {
    console.log(`🧹 Retention : keeping latest ${keepCount} backup(s) (${deletedCount} old backup(s) pruned)`);
  }
  if (generatedPassword) {
    console.log(`\n🔐 RECOVERY PASSWORD (SAVE THIS SAFELY — IT IS NOT STORED ANYWHERE):`);
    console.log(`   ${password}\n`);
  }
}

runBackup().catch(async (err) => {
  console.error('❌ Backup failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
