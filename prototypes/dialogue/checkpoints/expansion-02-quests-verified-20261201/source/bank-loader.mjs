import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function loadBank() {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const files = (await readdir(path.join(root, 'data'))).filter(f => f.endsWith('.json')).sort();
  const bank = { npcs: [], scenes: [], quests: [] }, extensions = [];
  for (const file of files) {
    const part = JSON.parse(await readFile(path.join(root, 'data', file), 'utf8'));
    bank.npcs.push(...(part.npcs || [])); bank.scenes.push(...(part.scenes || []));
    bank.quests.push(...(part.quests || [])); extensions.push(...(part.npcExtensions || []));
  }
  for (const extension of extensions) {
    const npc = bank.npcs.find(n => n.id === extension.id);
    if (!npc) throw new Error(`Unknown resident extension: ${extension.id}`);
    npc.barks.push(...(extension.barks || []));
  }
  return { bank, files };
}
