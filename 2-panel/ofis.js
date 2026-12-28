// Agent ofisi: bu kompüterdəki Claude agentlərinin canlı paneli.
// Yalnız oxuyur: ~/.claude/projects/**/subagents/agent-*.meta.json (rol, tapşırığın qısa adı, bitib-bitmədiyi).
// Söhbətin mətnini göstərmir və heç yerə göndərmir. Yalnız bu kompüterdən açılır (127.0.0.1).
// İşə salmaq (PowerShell): node "$HOME\agent-office\ofis.js" --open   Dayandırmaq: Ctrl+C və ya pəncərəni bağla.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');

const PORT = Number(process.env.AGENT_OFFICE_PORT || 4777);
const ROOT = process.env.AGENT_OFFICE_ROOT || path.join(os.homedir(), '.claude', 'projects');
const LOOKBACK_MS = 24 * 3600e3;   // son 1 günün agentləri
const STALE_MS = 30 * 60e3;        // 30 dəqiqə heç nə yazmayan agent "yarımçıq" sayılır
const ROLE = {
  po: 'po', 'product-owner': 'po', ba: 'ba', 'business-analyst': 'ba', 'data-analyst': 'da',
  'solution-architect': 'sa', 'enterprise-architect': 'ea', developer: 'dev', qa: 'qa', 'qa-reviewer': 'qa',
};
const done = new Map();            // bitmiş agentlər təkrar oxunmur

// config.json "agentTypes": öz agent adlarınızı masalara bağlamaq üçün
try {
  const extra = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')).agentTypes || {};
  for (const [k, v] of Object.entries(extra)) if (Object.values(ROLE).includes(v)) ROLE[k] = v;
} catch (e) { console.error('config.json oxunmadı: ' + e.message); }

// Layihənin adı (iş qovluğunun son hissəsi); qovluqsuz sessiyalarda boş qalır
function projectOf(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(64 * 1024), n = fs.readSync(fd, buf, 0, buf.length, 0);
    const m = /"cwd":("(?:[^"\\]|\\.)*")/.exec(buf.toString('utf8', 0, n));
    const name = m ? path.win32.basename(JSON.parse(m[1])) : '';
    return /^scratch-/.test(name) ? '' : name.slice(0, 40);
  } catch { return ''; } finally { if (fd !== undefined) fs.closeSync(fd); }
}

const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const stat = f => { try { return fs.statSync(f); } catch { return null; } };

// "finished" yazılmayan köhnə qeydlər üçün: son cavab tam bitibmi?
function endedByLog(file, size) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const n = Math.min(size, 256 * 1024), buf = Buffer.alloc(n);
    fs.readSync(fd, buf, 0, n, size - n);
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"assistant"')) continue;
      let o; try { o = JSON.parse(lines[i]); } catch { continue; }
      if (o.type === 'assistant') return !!o.message && o.message.stop_reason === 'end_turn';
    }
  } catch { /* oxunmadı: bitməmiş say */ } finally { if (fd !== undefined) fs.closeSync(fd); }
  return false;
}

function scan(now = Date.now()) {
  const runs = [];
  for (const p of list(ROOT)) if (p.isDirectory()) for (const s of list(path.join(ROOT, p.name))) {
    if (!s.isDirectory()) continue;
    const dir = path.join(ROOT, p.name, s.name, 'subagents');
    for (const f of list(dir)) {
      if (!f.name.startsWith('agent-') || !f.name.endsWith('.meta.json')) continue;
      const metaFile = path.join(dir, f.name);
      const ms = stat(metaFile); if (!ms) continue;
      const logFile = metaFile.replace(/\.meta\.json$/, '.jsonl');
      const ls = stat(logFile);
      const last = Math.max(ms.mtimeMs, ls ? ls.mtimeMs : 0);
      if (now - last > LOOKBACK_MS) continue;
      const cached = done.get(metaFile);
      if (cached && cached.last === last) { runs.push(cached); continue; }
      let m; try { m = JSON.parse(fs.readFileSync(metaFile, 'utf8')); } catch { continue; }
      const role = ROLE[m.agentType]; if (!role) continue;
      const finished = m.finished === true || (ls ? endedByLog(logFile, ls.size) : false);
      const proj = ls ? projectOf(logFile) : '';
      const run = { role, task: (proj ? `[${proj}] ` : '') + String(m.description || 'Tapşırıq').slice(0, 120), start: Math.min(ms.birthtimeMs, ls ? ls.birthtimeMs : Infinity), last,
        state: finished ? 'done' : now - last > STALE_MS ? 'stale' : 'working' };
      if (finished) done.set(metaFile, run);
      runs.push(run);
    }
  }
  return runs;
}

const dur = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} san` : `${Math.floor(s / 60)} dəq ${s % 60} san`; };

function status() {
  const out = {};
  for (const r of scan()) (out[r.role] = out[r.role] || []).push(r);
  for (const role of Object.keys(out)) {
    const all = out[role].sort((a, b) => b.last - a.last);
    const active = all.filter(r => r.state === 'working').sort((a, b) => b.start - a.start);
    const prev = all.find(r => r.state !== 'working');
    const cur = active[0] || prev;
    out[role] = {
      state: active.length ? 'working' : prev.state === 'done' ? 'report' : 'idle',
      at: new Date(active.length ? cur.start : cur.last).toISOString(),
      task: active.length ? cur.task + (active.length > 1 ? ` (+${active.length - 1} paralel)` : '') : undefined,
      report: prev ? prev.task + (prev.state === 'done' ? ` — bitdi, ${dur(prev.last - prev.start)}` : ' — yarımçıq qaldı') : undefined,
      today: all.length,
    };
  }
  return out;
}

// Panelin "masada / kənarda" vaxtı üçün: hər rolun iş aralıqları (paralel işlər birləşdirilir)
function events() {
  const by = {}, ev = [], iso = t => new Date(t).toISOString();
  for (const r of scan()) (by[r.role] = by[r.role] || []).push(r);
  for (const [role, runs] of Object.entries(by)) {
    runs.sort((a, b) => a.start - b.start);
    let cur = null;
    const flush = () => { ev.push({ role, state: 'working', at: iso(cur.start) }); if (!cur.open) ev.push({ role, state: 'report', at: iso(cur.end) }); };
    for (const r of runs) {
      const open = r.state === 'working', end = open ? Infinity : r.last;
      if (cur && r.start <= cur.end) { cur.end = Math.max(cur.end, end); cur.open = cur.open || open; continue; }
      if (cur) flush();
      cur = { start: r.start, end, open };
    }
    if (cur) flush();
  }
  return ev.sort((a, b) => a.at < b.at ? -1 : 1).map(e => JSON.stringify(e)).join('\n');
}

const TYPES = { '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const STATIC = /^\/(config\.json|dialogs\.json|img\/[a-z_]+\.(?:png|jpg))$/;   // yalnız bu fayllar verilir

if (process.argv.includes('--once')) { console.log(JSON.stringify(status(), null, 1)); process.exit(0); }

const url = `http://localhost:${PORT}/`;
const server = http.createServer((req, res) => {
  const host = String(req.headers.host || '');
  if (host !== `localhost:${PORT}` && host !== `127.0.0.1:${PORT}`) { res.writeHead(403); return res.end(); }
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  const p = req.url.split('?')[0];
  const send = (type, body) => { res.writeHead(200, { 'Content-Type': type.startsWith('image/') ? type : type + '; charset=utf-8', 'Cache-Control': type.startsWith('image/') ? 'max-age=3600' : 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(body); };
  try {
    if (p === '/') return send('text/html', fs.readFileSync(path.join(__dirname, 'index.html')));
    if (p === '/status.json') return send('application/json', JSON.stringify(status()));
    if (p === '/events.jsonl') return send('text/plain', events());
    if (STATIC.test(p)) return send(TYPES[path.extname(p)], fs.readFileSync(path.join(__dirname, p)));
  } catch (e) { console.error(e.message); res.writeHead(500); return res.end(); }
  res.writeHead(404); res.end();
});
const open = () => { if (process.argv.includes('--open')) require('child_process').spawn('explorer.exe', [url], { detached: true, stdio: 'ignore' }).unref(); };
server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`Panel artıq işləyir: ${url}`); open(); setTimeout(() => process.exit(0), 1500); }
  else { console.error(e.message); process.exit(1); }
});
server.listen(PORT, '127.0.0.1', () => { console.log(`Agent ofisi: ${url}\nDayandırmaq üçün Ctrl+C.`); open(); });
