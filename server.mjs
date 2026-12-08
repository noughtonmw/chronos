import http from 'node:http';
import { readFile,stat } from 'node:fs/promises';
import { resolve,extname,sep } from 'node:path';
const root=resolve(process.argv[2]||'.'),port=Number(process.argv[3]||4173);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{try {let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(name.startsWith('/chronos/'))name=name.slice(8);const file=resolve(root,'.'+name);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}const target=(await stat(file)).isDirectory()?resolve(file,'index.html'):file;res.writeHead(200,{'Content-Type':mime[extname(target)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(await readFile(target));}catch{res.writeHead(404).end('Not found');}}).listen(port,'127.0.0.1',()=>console.log(`Chronos: http://127.0.0.1:${port}/chronos/`));
