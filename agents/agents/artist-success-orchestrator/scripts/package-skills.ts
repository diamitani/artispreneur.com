import { readdir, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('skills'), output = resolve('dist/skills');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
console.log('Skill packaging initialized for artist-success-orchestrator.');
