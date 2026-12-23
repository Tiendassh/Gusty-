import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const ST_BASE = (process.env.SILLYTAVERN_URL || 'http://127.0.0.1:8010').replace(/\/+$/, '');
const DATA_DIR = process.env.SILLYTAVERN_DATA_DIR || '/opt/sillytavern-2/data';
const AVATARS_DIR = process.env.SILLYTAVERN_AVATARS_DIR || path.join(DATA_DIR, 'avatars');
const BACKUP_DIR = path.join(ROOT, 'backups');
const TOKEN_FILE = path.join(ROOT, '.cami-token');
const MIME = { '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.gif':'image/gif' };

fs.mkdirSync(BACKUP_DIR, { recursive: true });
let token = process.env.CAMI_STUDIO_TOKEN?.trim();
if (!token && fs.existsSync(TOKEN_FILE)) token = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
if (!token) {
  token = crypto.randomBytes(24).toString('base64url');
  fs.writeFileSync(TOKEN_FILE, token + '\n', { mode: 0o600 });
}
const safeName = (v) => path.basename(String(v || ''));
const send = (res, status, body, type='application/json; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};
const readBody = (req, limit=14*1024*1024) => new Promise((resolve,reject)=>{
  let size=0, chunks=[];
  req.on('data', c=>{ size+=c.length; if(size>limit){ reject(new Error('El archivo supera el límite permitido.')); req.destroy(); } else chunks.push(c); });
  req.on('end',()=>{ try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('JSON inválido.')); } });
  req.on('error',reject);
});
const authorized = (req) => (req.headers.authorization || '') === `Bearer ${token}`;
async function stFetch(route, options={}) {
  const response = await fetch(ST_BASE + route, { ...options, signal: AbortSignal.timeout(12000) });
  const text = await response.text();
  let data; try { data = text ? JSON.parse(text) : {}; } catch { data = { raw:text.slice(0,500) }; }
  if (!response.ok) throw new Error(data.error || `SillyTavern respondió HTTP ${response.status}`);
  return data;
}
function listAvatars() {
  if (!fs.existsSync(AVATARS_DIR)) throw new Error(`No existe la carpeta de avatares: ${AVATARS_DIR}`);
  return fs.readdirSync(AVATARS_DIR, { withFileTypes:true })
    .filter(e=>e.isFile() && MIME[path.extname(e.name).toLowerCase()])
    .map(e=>{ const p=path.join(AVATARS_DIR,e.name), s=fs.statSync(p); return { filename:e.name, bytes:s.size, updatedAt:s.mtime.toISOString(), url:`/api/avatar-file/${encodeURIComponent(e.name)}` }; })
    .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
}
const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'POST' && url.pathname === '/api/login') {
      const body = await readBody(req, 4096);
      return body.token === token ? send(res,200,{ok:true}) : send(res,401,{error:'Clave incorrecta.'});
    }
    if (url.pathname.startsWith('/api/') && !authorized(req)) return send(res,401,{error:'Ingresá la clave del servicio.'});
    if (req.method === 'GET' && url.pathname === '/api/status') {
      const health = await stFetch('/api/health');
      return send(res,200,{ok:true,service:'Cami Profile Studio',port:PORT,sillytavern:health.ok !== false,avatars:listAvatars().length});
    }
    if (req.method === 'GET' && url.pathname === '/api/avatars') return send(res,200,{avatars:listAvatars()});
    if (req.method === 'GET' && url.pathname.startsWith('/api/avatar-file/')) {
      const filename=safeName(decodeURIComponent(url.pathname.slice('/api/avatar-file/'.length)));
      if (!/^[a-z0-9_-]+\.(png|jpe?g|webp|gif)$/i.test(filename)) return send(res,400,{error:'Nombre inválido.'});
      const full=path.join(AVATARS_DIR,filename);
      if (!fs.existsSync(full)) return send(res,404,{error:'Imagen no encontrada.'});
      res.writeHead(200,{'Content-Type':MIME[path.extname(filename).toLowerCase()],'Cache-Control':'private, max-age=60','X-Content-Type-Options':'nosniff'});
      return fs.createReadStream(full).pipe(res);
    }
    if (req.method === 'GET' && url.pathname === '/api/workspace') {
      const data=await stFetch('/api/workspace');
      return send(res,200,data);
    }
    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const body=await readBody(req);
      const filename=safeName(body.filename);
      if (!/^[a-z0-9_-]+\.(png|jpe?g|webp|gif)$/i.test(filename)) return send(res,400,{error:'Formato o nombre de imagen no válido.'});
      if (typeof body.base64 !== 'string' || body.base64.length > 14*1024*1024) return send(res,400,{error:'Imagen inválida o demasiado grande.'});
      const data=await stFetch('/api/avatars/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename,base64:body.base64})});
      return send(res,200,data);
    }
    if (req.method === 'POST' && url.pathname === '/api/assign-avatar') {
      const body=await readBody(req, 4096);
      const filename=safeName(body.filename);
      const characterId=String(body.characterId || '');
      if (!/^[a-z0-9_-]+\.(png|jpe?g|webp|gif)$/i.test(filename)) return send(res,400,{error:'Imagen no válida.'});
      if (!fs.existsSync(path.join(AVATARS_DIR,filename))) return send(res,404,{error:'La imagen no existe en la biblioteca.'});
      const result=await stFetch('/api/workspace');
      const workspace=result.workspace;
      if (!workspace || !Array.isArray(workspace.personajes)) return send(res,409,{error:'SillyTavern no devolvió un espacio de trabajo con personajes.'});
      const matches=workspace.personajes.filter(c=>c && c.id===characterId);
      if (matches.length !== 1) return send(res,404,{error:'No se encontró un personaje único con ese ID.'});
      const target=matches[0];
      if (!/cami/i.test(target.name || target.id || '')) return send(res,403,{error:'Esta primera versión solo permite asignar la imagen al personaje Cami.'});
      const stamp=new Date().toISOString().replace(/[:.]/g,'-');
      fs.writeFileSync(path.join(BACKUP_DIR,`workspace-before-${stamp}.json`),JSON.stringify(workspace,null,2),{mode:0o600});
      target.avatar=`/api/avatars/file/${encodeURIComponent(filename)}`;
      await stFetch('/api/workspace',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(workspace)});
      return send(res,200,{ok:true,character:target.name,avatar:target.avatar,backup:`backups/workspace-before-${stamp}.json`});
    }
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      return fs.createReadStream(path.join(ROOT,'public','index.html')).pipe(res);
    }
    return send(res,404,{error:'Ruta no encontrada.'});
  } catch (error) {
    console.error('[cami-profile-studio]',error);
    return send(res,500,{error:error instanceof Error ? error.message : 'Error interno.'});
  }
});
server.listen(PORT,HOST,()=>console.log(`Cami Profile Studio escuchando en http://${HOST}:${PORT}\nClave de acceso: ${token}\nSillyTavern: ${ST_BASE}\nAvatares: ${AVATARS_DIR}`));
