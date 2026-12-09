import { readdir, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import archiver from 'archiver';
import { createWriteStream } from 'node:fs';
const source = resolve('skills'), output = resolve('dist/skills'); await rm(output,{recursive:true,force:true}); await mkdir(output,{recursive:true});
for (const name of await readdir(source)) { const archive=archiver('zip',{zlib:{level:9}}); const stream=createWriteStream(resolve(output,`${name}.zip`)); archive.pipe(stream); archive.directory(resolve(source,name),false); await archive.finalize(); await new Promise<void>((ok,fail)=>stream.on('close',ok).on('error',fail)); }
