import {writeFile} from 'node:fs/promises';
import {buildCatalog} from '../lib/federation.mjs';

const catalog = await buildCatalog();
await writeFile(new URL('../lib/tools.json',import.meta.url),
  JSON.stringify(catalog,null,2)+'\n');
