import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { INCOMING_DIR, TEMPLATES_DIR } from './lib/event-store.mjs';

const root = process.cwd();

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] ?? null;
}

function todayEventDate() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `${day}.${month}.${year}`;
}

// Copies the event template (standings only) into data/incoming as a draft to fill in.
async function main() {
  const outArg = parseArg('--out');
  const templatePath = path.resolve(root, TEMPLATES_DIR, 'new-event.template.json');
  const outputPath = outArg ? path.resolve(root, outArg) : path.resolve(root, INCOMING_DIR, `incoming_${todayEventDate()}.json`);

  await mkdir(path.dirname(outputPath), { recursive: true });
  await copyFile(templatePath, outputPath);

  const rel = path.relative(root, outputPath);
  console.log(`Created ${rel}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
