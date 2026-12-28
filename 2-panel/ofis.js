// Agent ofisi: bu kompüterdəki Claude agentlərinin canlı paneli.
// Yalnız oxuyur: ~/.claude/projects/**/subagents/agent-*.meta.json (rol, tapşırığın qısa adı, bitib-bitmədiyi).
// Əsas sessiyaların qeydindən (~/.claude/projects/*/*.jsonl) isə yalnız bunu çıxarır: əmr nə vaxt verilib, icrası bitibmi, kimin adı çəkilib,
// hansı addım gedir (faylın adı, əmrin qısa izahı, plan addımı). Fiqurlar yalnız bu real addımlardan danışır.
// Yazdığınız mesajların və cavabların mətnini göstərmir və heç yerə göndərmir. Yalnız bu kompüterdən açılır (127.0.0.1).
// İşə salmaq (PowerShell): node "$HOME\agent-office\ofis.js" --open   Dayandırmaq: Ctrl+C və ya pəncərəni bağla.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');

const PORT = Number(process.env.AGENT_OFFICE_PORT || 4777);
const ROOT = process.env.AGENT_OFFICE_ROOT || path.join(os.homedir(), '.claude', 'projects');
const LOOKBACK_MS = 24 * 3600e3;   // son 1 günün agentləri
const ROLES = ['po', 'ba', 'da', 'sa', 'ea', 'dev', 'qa', 'app'];
const STALE_MS = 30 * 60e3;        // 30 dəqiqə heç nə yazmayan agent "yarımçıq" sayılır
const ROLE = {
  po: 'po', 'product-owner': 'po', ba: 'ba', 'business-analyst': 'ba', 'data-analyst': 'da',
  'solution-architect': 'sa', 'enterprise-architect': 'ea', developer: 'dev', 'app-developer': 'app', qa: 'qa', 'qa-reviewer': 'qa',
};
const ORDER_STALE_MS = 10 * 60e3;  // 10 dəqiqə heç nə yazılmayan əmr dayanmış sayılır
const GRACE_MS = 15e3;             // əmr bitəndən sonra komanda bu qədər masada qalır
const NAMES = {};                  // agentin adı → rol (əmrdə adı çəkiləni tanımaq üçün)
const done = new Map();            // bitmiş agentlər təkrar oxunmur

// config.json "agentTypes": öz agent adlarınızı masalara bağlamaq üçün
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')), extra = cfg.agentTypes || {};
  for (const [role, a] of Object.entries(cfg.agents || {})) if (a.person) NAMES[norm(a.person).trim()] = role;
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

function norm(t) {
  return t.toLocaleLowerCase('az').replace(/ə/g, 'e').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/[^a-z0-9]+/g, ' ');
}
const rolesIn = text => {
  const words = norm(text.replace(/<system-reminder>[\s\S]*?(<\/system-reminder>|$)/g, ' ')).split(' ');      // proqramın əlavə etdiyi mətn (CLAUDE.md və s.) istifadəçinin sözü deyil
  const hit = Object.keys(NAMES).filter(n => words.some(w => w.startsWith(n))).map(n => NAMES[n]);
  return hit.length > 3 ? [] : hit;      // hamının adı keçirsə, bu müraciət yox, komanda haqqında mətndir
};

// --- əmrlər: istifadəçinin Claude-a yazdığı tapşırıq. Fayl hissə-hissə oxunur (yalnız yeni sətirlər).
const sessions = new Map();
const cutTo = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s; };
// addımın danışılan forması: [indi, sonra]
function factOf(b) {
  const n = String(b.name || ''), i = b.input || {}, file = i.file_path || i.notebook_path, base = file ? cutTo(path.win32.basename(String(file)), 32) : '';
  if (base && /^(Edit|Write|NotebookEdit)$/.test(n)) return [`${base} faylını dəyişirəm`, `${base} faylını dəyişdim`];
  if (base && n === 'Read') return [`${base} faylına baxıram`, `${base} faylına baxdım`];
  if (/^(Grep|Glob)$/.test(n)) return ['Layihədə axtarış edirəm', 'Layihədə axtarış etdim'];
  if (/^Web(Search|Fetch)$/.test(n)) return ['İnternetdə mənbə axtarıram', 'İnternetdə mənbələrə baxdım'];
  if (/^(Agent|Task|Bash|PowerShell)$/.test(n) && i.description) return /^[AT]/.test(n) ? [`Tapşırıq verdim: ${cutTo(i.description, 40)}`, `Tapşırıq vermişdim: ${cutTo(i.description, 40)}`] : [`Əmr işlədirəm: ${cutTo(i.description, 40)}`, `Əmr işlətdim: ${cutTo(i.description, 40)}`];
  const step = (Array.isArray(i.items) ? i.items : Array.isArray(i.todos) ? i.todos : []).find(x => x && x.status === 'in_progress');
  return step && step.content ? [`İndiki addım: ${cutTo(step.content, 44)}`, `Bu addımı gördük: ${cutTo(step.content, 44)}`] : null;
}
const SQL_FILE = /\.(sql|pks|pkb|pkg|pck|pls|plb|plsql|prc|fnc|trg|vw|tps|tpb|typ|ddl|dml)$/i;      // baza kodu: Elvin, qalanı: Orxan
// Claude-un indi etdiyi addım → həmin işin sahibi olan rol (yalnız alətin adından, məzmun göstərilmir)
function stepOf(b) {
  const n = String(b.name || ''), cmd = String((b.input || {}).command || '');
  if (/^(Agent|Task)$/.test(n)) return ['po', 'işi bölüşdürür'];
  if (/^(Edit|Write|NotebookEdit)$/.test(n)) return SQL_FILE.test(String((b.input || {}).file_path || '')) ? ['dev', 'SQL yazır'] : ['app', 'kod yazır'];
  if (/^(Bash|PowerShell)$/.test(n)) return /\b(test|pytest|jest|vitest|lint)\b/.test(cmd) ? ['qa', 'testləri işlədir'] : ['dev', 'komanda işlədir'];
  if (/browser|chrome|computer|preview/i.test(n)) return ['qa', 'nəticəni yoxlayır'];
  if (/jira|confluence|atlassian|docs|notion/i.test(n)) return ['ba', 'tələblərə baxır'];
  if (/^(Read|Grep|Glob|WebSearch|WebFetch)$/.test(n) || /search|query|get|list|read|fetch/i.test(n)) return ['da', 'məlumat axtarır'];
  return ['po', 'işi aparır'];
}
const textOf = c => typeof c === 'string' ? c : Array.isArray(c) && !c.some(b => b.type === 'tool_result') ? c.filter(b => b.type === 'text').map(b => b.text).join('\n') : null;
function feed(s, o) {
  if (o.isSidechain) return;
  const t = Date.parse(o.timestamp) || s.last;
  if (o.cwd && s.proj === null) { const n = path.win32.basename(o.cwd); s.proj = /^scratch-/.test(n) ? '' : n.slice(0, 40); }
  const cur = s.orders[s.orders.length - 1];
  const finish = () => { if (cur && !cur.end) cur.end = t; };
  if (o.type === 'assistant' && o.message) {
    if (cur && !cur.end && Array.isArray(o.message.content)) for (const b of o.message.content) if (b.type === 'tool_use') {
      const [role, label] = stepOf(b);
      cur.steps[role] = { label, t }; cur.lastStep = role;
      const fact = factOf(b), who = fact && /^(İndiki)/.test(fact[0]) ? 'po' : role;
      if (fact) cur.facts = [...cur.facts.filter(x => x.now !== fact[0]), { role: who, now: fact[0], was: fact[1] }].slice(-20);
      const agent = /^(Agent|Task)$/.test(b.name) && ROLE[(b.input || {}).subagent_type];
      if (agent) cur.spawned = [...new Set([...cur.spawned, agent])];
    }
    if (['end_turn', 'stop_sequence', 'max_tokens', 'refusal'].includes(o.message.stop_reason)) finish();
  } else if (o.type === 'user' && o.message && !o.isMeta) {
    const text = textOf(o.message.content);
    if (text === null || /^\s*<(local-command|command-name|bash-)/.test(text)) return;
    if (text.startsWith('[Request interrupted')) return finish();
    if (cur && /^\s*(<task-notification>|\[SYSTEM NOTIFICATION)/.test(text)) { cur.end = 0; return; }      // arxa plandakı agent qayıtdı: eyni əmr davam edir
    if (cur && !cur.end) cur.roles = [...new Set([...cur.roles, ...rolesIn(text)])];
    else s.orders.push({ start: t, end: 0, roles: rolesIn(text), proj: s.proj, steps: {}, lastStep: 'po', facts: [], spawned: [] });
  } else if (o.type === 'attachment' && o.attachment && o.attachment.type === 'queued_command' && cur && !cur.end) {   // iş gedərkən yazılan əlavə
    cur.roles = [...new Set([...cur.roles, ...rolesIn(textOf(o.attachment.prompt) || '')])];
  }
}
function orders(now = Date.now()) {
  const out = [];
  for (const p of list(ROOT)) if (p.isDirectory()) for (const f of list(path.join(ROOT, p.name))) {
    if (!f.isFile() || !f.name.endsWith('.jsonl')) continue;
    const file = path.join(ROOT, p.name, f.name), st = stat(file);
    if (!st || now - st.mtimeMs > LOOKBACK_MS) { sessions.delete(file); continue; }
    let s = sessions.get(file);
    if (!s || st.size < s.off) sessions.set(file, s = { off: 0, rest: Buffer.alloc(0), orders: [], proj: null, last: 0 });
    s.last = st.mtimeMs;
    if (st.size > s.off) {
      let fd;
      try {
        fd = fs.openSync(file, 'r');
        const buf = Buffer.alloc(4 * 1024 * 1024);
        for (let n; (n = fs.readSync(fd, buf, 0, buf.length, s.off)) > 0;) {
          s.off += n;
          const all = Buffer.concat([s.rest, buf.subarray(0, n)]), cut = all.lastIndexOf(10);
          s.rest = Buffer.from(all.subarray(cut + 1));
          if (cut >= 0) for (const line of all.toString('utf8', 0, cut).split('\n')) {
            if (!/"type":"(user|assistant|attachment)"/.test(line)) continue;
            try { feed(s, JSON.parse(line)); } catch { /* yarımçıq sətir */ }
          }
        }
      } catch { /* növbəti dəfə oxunar */ } finally { if (fd !== undefined) fs.closeSync(fd); }
    }
    s.orders = s.orders.filter((o, i) => i === s.orders.length - 1 || now - o.end < LOOKBACK_MS);
    for (const o of s.orders) {
      const stale = !o.end && now - s.last > ORDER_STALE_MS;
      const end = stale ? s.last : o.end;
      if (!end || now - end < LOOKBACK_MS) out.push({ ...o, sid: f.name.slice(0, -6), end, stale, active: !end });
    }
  }
  return out.sort((a, b) => b.start - a.start);
}

const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const stat = f => { try { return fs.statSync(f); } catch { return null; } };

// "finished" yazılmayıbsa, son mesaja baxılır: 'done' cavab tam bitib, 'stale' istifadəçi agenti dayandırıb, null hələ işləyir (davam etdirilən agent də)
function endByLog(file, size) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const n = Math.min(size, 256 * 1024), buf = Buffer.alloc(n);
    fs.readSync(fd, buf, 0, n, size - n);
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!/"type":"(user|assistant)"/.test(lines[i])) continue;
      let o; try { o = JSON.parse(lines[i]); } catch { continue; }
      if (o.type === 'assistant') return o.message && o.message.stop_reason === 'end_turn' ? 'done' : null;
      if (o.type === 'user') return /^\[Request interrupted/.test(textOf((o.message || {}).content) || '') ? 'stale' : null;      // alətin nəticəsindəki eyni mətn sayılmır
    }
  } catch { /* oxunmadı: bitməmiş say */ } finally { if (fd !== undefined) fs.closeSync(fd); }
  return null;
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
      const role = ROLE[m.agentType] || '';      // '' : fiquru olmayan köməkçi agent
      const end = m.finished === true ? 'done' : ls ? endByLog(logFile, ls.size) : null;
      const proj = ls ? projectOf(logFile) : '';
      const run = { role, sid: s.name, name: String(m.description || 'tapşırıq'), task: (proj ? `[${proj}] ` : '') + String(m.description || 'Tapşırıq').slice(0, 120), start: Math.min(ms.birthtimeMs, ls ? ls.birthtimeMs : Infinity), last,
        state: end || (now - last > STALE_MS ? 'stale' : 'working') };
      if (end === 'done') done.set(metaFile, run);
      runs.push(run);
    }
  }
  return runs;
}

const dur = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} san` : `${Math.floor(s / 60)} dəq ${s % 60} san`; };

function status() {
  const out = {}, runs = scan(), busy = new Set(runs.filter(r => r.state === 'working').map(r => r.sid));
  for (const r of runs) if (r.role) (out[r.role] = out[r.role] || []).push(r);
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
      facts: all.slice(0, 4).reverse().map(r => (r.state === 'working' ? 'Üzərində işləyirəm: ' : r.state === 'done' ? 'Bitirdim: ' : 'Yarımçıq qaldı: ') + cutTo(r.name, 40)),
    };
  }
  out._helpers = runs.filter(r => !r.role && r.state === 'working').length;
  // Əmr verilibsə heç kim istirahətdə qalmır: Rauf (PO), adı çəkilənlər və Claude-un indiki addımına uyğun rol tərpənir, qalanlar masada hazır gözləyir.
  // "İşləyir" yalnız həqiqətən işə salınmış agentə yazılır.
  const now = Date.now(), all = orders(now);
  // cavab bitib, amma həmin sessiyanın agenti arxa planda hələ işləyirsə, əmr davam edir
  const active = all.filter((o, i) => o.active || (busy.has(o.sid) && all.findIndex(x => x.sid === o.sid) === i));
  const lastOrder = active[0] || all.slice().sort((a, b) => b.end - a.end)[0];
  if (lastOrder) {
    const o = lastOrder, tagOf = x => x.proj ? `[${x.proj}] ` : '', tag = tagOf(o), takers = new Map([['po', [tag, 'işi aparır']]]);
    for (const x of active) {
      for (const r of x.roles) if (!takers.has(r)) takers.set(r, [tagOf(x), 'əmrdə adı çəkilib, agenti indi işləmir']);
      for (const [r, s] of Object.entries(x.steps)) if (r === x.lastStep || now - s.t < 20e3) takers.set(r, [tagOf(x), s.label]);
    }
    for (const role of ROLES) {
      const cur = out[role] || {};
      if (cur.state === 'working') continue;
      if (active.length) out[role] = takers.has(role)
        ? { ...cur, state: 'order', at: new Date(o.start).toISOString(), task: takers.get(role).join('Claude özü edir: ') + (active.length > 1 ? ` (+${active.length - 1} əmr)` : '') }
        : { ...cur, state: 'ready', at: new Date(o.start).toISOString(), task: 'Masadadır, tapşırığa hazırdır' };
      else if (role === 'po' && o.end > Date.parse(cur.at || 0)) out.po = { ...cur, state: 'report', at: new Date(o.end).toISOString(), report: tag + (o.stale ? 'Əmr yarımçıq qaldı' : `Əmr icra olundu, ${dur(o.end - o.start)}`) };
      else if (now - o.end < GRACE_MS && cur.state !== 'report') out[role] = { ...cur, state: 'ready', at: new Date(o.end).toISOString(), task: 'Masadadır, tapşırığa hazırdır' };
    }
    // böyük iş: Rauf adla çağırılmadan işə düşüb və ya ən azı 3 agent qoşulub (iki developer bir sayılır) → paneldə qısa iclas (yalnız görüntü)
    const big = active.find(x => (x.spawned.includes('po') && !x.roles.includes('po')) || new Set(x.spawned.map(r => r === 'app' ? 'dev' : r)).size >= 3);
    out._order = { active: active.length, since: new Date(o.start).toISOString(), big: big ? new Date(big.start).toISOString() : undefined };
    // başqa işin addımları qarışmasın: yalnız icra olunan əmrlər, boş vaxt isə yalnız sonuncu əmr
    if (active.length) for (const role of ROLES) if (out[role] && out[role].state !== 'working') delete out[role].facts;
    for (const x of active.length ? active : [o]) for (const f of x.facts) {
      const r = out[f.role] = out[f.role] || { state: 'idle' };
      (r.facts = r.facts || []).push('Claude: ' + (active.includes(x) ? f.now : f.was));      // addımı agent yox, Claude edib
    }
  }
  return out;
}

// Panelin "işdə / boş" vaxtı üçün: yalnız işə salınmış agentlərin iş aralıqları (paralel işlər birləşdirilir), Claude-un öz işi sayılmır
function events() {
  const by = {}, ev = [], iso = t => new Date(t).toISOString();
  for (const r of scan()) if (r.role) (by[r.role] = by[r.role] || []).push(r);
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

// Sonradan əlavə olunan fiqurun şəkilləri (img/<rol>_<poza>.png): eni / hündürlüyü. Hamısı yoxdursa, panel fiquru göstərmir, yalnız kartı göstərir.
function figures() {
  const out = {};
  for (const f of list(path.join(__dirname, 'img'))) {
    const m = /^(app)_([a-z]+)\.png$/.exec(f.name); if (!m) continue;
    try { const b = fs.readFileSync(path.join(__dirname, 'img', f.name)); (out[m[1]] = out[m[1]] || {})[m[2]] = b.readUInt32BE(16) / b.readUInt32BE(20); } catch { /* oxunmayan şəkil yoxdur sayılır */ }
  }
  return out;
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
    if (p === '/figures.json') return send('application/json', JSON.stringify(figures()));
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
