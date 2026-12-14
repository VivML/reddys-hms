import { PGlite } from '@electric-sql/pglite';
import { writeFile } from 'node:fs/promises';

const database = new PGlite('memory://');
try {
  await database.waitReady;
  const archive = await database.dumpDataDir('gzip');
  await writeFile('dist/demo-database.tar.gz', Buffer.from(await archive.arrayBuffer()));
} finally {
  await database.close();
}

