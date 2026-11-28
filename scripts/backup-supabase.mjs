#!/usr/bin/env node
/**
 * JurnalDesk full backup utility.
 * Required: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * Requires pg_dump in PATH. Writes private files under ./backups/.
 * Never commit the resulting backup: it contains production data.
 */
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile, chmod } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const required = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error('Missing environment variables: ' + missing.join(', '));
  process.exit(1);
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupDir = path.resolve('backups', timestamp);
await mkdir(backupDir, { recursive: true, mode: 0o700 });
await chmod(backupDir, 0o700);

const dumpPath = path.join(backupDir, 'database-full.sql');
console.log('Creating PostgreSQL SQL dump...');
const dump = spawnSync('pg_dump', [
  '--dbname', process.env.DATABASE_URL,
  '--format=plain',
  '--no-owner',
  '--no-privileges',
  '--verbose',
  '--file', dumpPath,
], { stdio: 'inherit', env: process.env });
if (dump.error) throw dump.error;
if (dump.status !== 0) {
  console.error('pg_dump failed with exit code ' + dump.status + '. Backup is incomplete.');
  process.exit(dump.status || 1);
}
await chmod(dumpPath, 0o600);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const storageRoot = path.join(backupDir, 'storage');
await mkdir(storageRoot, { recursive: true, mode: 0o700 });
const manifest = [];
const pageSize = 100;

async function downloadFolder(bucket, prefix = '') {
  let offset = 0;
  while (true) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: pageSize,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    });
    if (error) throw new Error('Storage list failed for ' + bucket + '/' + prefix + ': ' + error.message);
    if (!data?.length) break;

    for (const entry of data) {
      const objectPath = prefix ? prefix + '/' + entry.name : entry.name;
      if (entry.id == null && !entry.metadata) {
        await downloadFolder(bucket, objectPath);
        continue;
      }
      const { data: blob, error: downloadError } = await supabase.storage.from(bucket).download(objectPath);
      if (downloadError) throw new Error('Storage download failed for ' + bucket + '/' + objectPath + ': ' + downloadError.message);

      const segments = objectPath.split('/');
      if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
        throw new Error('Unsafe Storage object path: ' + objectPath);
      }
      const destination = path.resolve(storageRoot, bucket, ...segments);
      const allowedRoot = path.resolve(storageRoot, bucket) + path.sep;
      if (!destination.startsWith(allowedRoot)) throw new Error('Storage path escaped backup directory: ' + objectPath);
      await mkdir(path.dirname(destination), { recursive: true, mode: 0o700 });
      const bytes = Buffer.from(await blob.arrayBuffer());
      await writeFile(destination, bytes, { mode: 0o600 });
      manifest.push({ bucket, path: objectPath, size_bytes: bytes.length, content_type: blob.type || null });
      console.log('Downloaded ' + bucket + '/' + objectPath + ' (' + bytes.length + ' bytes)');
    }
    offset += data.length;
    if (data.length < pageSize) break;
  }
}

console.log('Enumerating Storage buckets and downloading objects...');
const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
if (bucketError) throw new Error('Cannot list Storage buckets: ' + bucketError.message);
for (const bucket of buckets ?? []) await downloadFolder(bucket.name);

const manifestPath = path.join(backupDir, 'storage-manifest.json');
await writeFile(manifestPath, JSON.stringify({
  created_at: new Date().toISOString(),
  project_url: process.env.SUPABASE_URL,
  bucket_count: buckets?.length ?? 0,
  object_count: manifest.length,
  objects: manifest,
}, null, 2), { mode: 0o600 });
await chmod(manifestPath, 0o600);

const readmePath = path.join(backupDir, 'README.txt');
await writeFile(readmePath, [
  'JurnalDesk backup',
  'Created: ' + new Date().toISOString(),
  '',
  'database-full.sql: PostgreSQL SQL dump.',
  'storage/: downloaded Storage objects, preserving bucket paths.',
  'storage-manifest.json: inventory of downloaded objects.',
  '',
  'Contains sensitive production data. Do not commit or share publicly.',
  'Test restoration in a separate staging project before relying on this backup.',
].join('\n'), { mode: 0o600 });
await chmod(readmePath, 0o600);

console.log('');
console.log('Backup completed: ' + backupDir);
console.log('Storage objects downloaded: ' + manifest.length);
console.log('Restore must first be tested in a separate staging project.');
