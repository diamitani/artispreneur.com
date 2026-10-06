import { readFile } from 'node:fs/promises';
const manifest = JSON.parse(await readFile('agent.manifest.json', 'utf8'));
if (!manifest.id || !manifest.entrypoint?.openapi || !Array.isArray(manifest.skills)) {
  throw new Error('Invalid agent manifest');
}
console.log('Agent manifest is structurally valid for artist-success-orchestrator.');
