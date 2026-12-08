import { mkdir,cp,rm,readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const dir=resolve('dist');
if(!dir.endsWith('chronos\\dist')&&!dir.endsWith('chronos/dist')&&dir!==resolve(process.cwd(),'dist'))throw new Error('Invalid output');
await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
for(const name of ['index.html','styles.css','manifest.webmanifest','sw.js','src','icons'])await cp(name,resolve(dir,name),{recursive:true});
JSON.parse(await readFile(resolve(dir,'manifest.webmanifest'),'utf8'));
console.log('Built static PWA in dist/');
