import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const folder = resolve(root, 'public/examples');
const examples = Object.fromEntries(readdirSync(folder).sort().map(name => [name, readFileSync(resolve(folder, name), 'utf8')]));
writeFileSync(resolve(root, 'lib/doc-examples.json'), JSON.stringify(examples, null, 2) + '\n');
