// backend/src/class/scripts/restore-class-backup.ts
//
// Restores an LMS backup file into MongoDB. Run it on the server, by hand.
//
//   npx ts-node src/class/scripts/restore-class-backup.ts <file.rubak>
//       -> only shows what would happen (nothing is changed)
//   npx ts-node src/class/scripts/restore-class-backup.ts <file.rubak> --yes
//       -> restores, but only into EMPTY LMS collections
//   npx ts-node src/class/scripts/restore-class-backup.ts <file.rubak> --yes --replace
//       -> deletes the current LMS data and puts the backup in its place
//
// Needs in .env (or the environment): COURSE_MONGODB_URI, COURSE_MONGODB_DATABASE
// (optional) and CLASS_BACKUP_KEY (the key the backup was made with).
// Stop the app first, restart it after. Registrations, payments and the old
// workshop certificates (MySQL) are not part of this and are not touched.

import 'dotenv/config';
import { promises as fs } from 'fs';
import { MongoClient } from 'mongodb';

import { BackupError, decodeBackup, restoreBackup } from '../utils/class-backup-codec';

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const apply = args.includes('--yes');
  const replace = args.includes('--replace');
  const uri = process.env.COURSE_MONGODB_URI;
  const key = process.env.CLASS_BACKUP_KEY;

  if (!file || !uri || !key) {
    console.error('Usage: restore-class-backup <file.rubak> [--yes] [--replace]');
    console.error('Needs COURSE_MONGODB_URI and CLASS_BACKUP_KEY in the environment.');
    process.exit(1);
  }

  const content = decodeBackup(await fs.readFile(file), key);
  console.log(`Backup made at ${content.header.createdAt}`);

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();

  try {
    const database = client.db(process.env.COURSE_MONGODB_DATABASE || 'research_ustad_courses');
    const result = await restoreBackup((name) => database.collection(name), content, { replace, apply });

    console.log(`\n${'collection'.padEnd(32)}${'in backup'.padStart(10)}${'now'.padStart(10)}`);
    for (const r of result.rows) {
      console.log(`${r.collection.padEnd(32)}${String(r.inBackup).padStart(10)}${String(r.now).padStart(10)}`);
    }

    console.log(
      result.applied
        ? `\nDone (${result.mode} mode). Restart the app so indexes are checked.`
        : '\nNothing was changed. Add --yes to restore (and --replace to overwrite existing data).',
    );
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error instanceof BackupError ? `Error: ${error.message}` : error);
  process.exit(1);
});