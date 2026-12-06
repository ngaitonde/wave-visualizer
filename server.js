// Wave Visualizer server
// - serves index.html
// - collects anonymous usage events (POST /api/events)
// - exposes Prometheus metrics on a separate port (GET /metrics)
// No dependencies: plain Node.js.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = +process.env.PORT || 8080;
const METRICS_PORT = +process.env.METRICS_PORT || 9100;
const page = fs.readFileSync(path.join(__dirname, 'index.html'));
// self-hosted fonts (fonts/*.woff2), loaded once at startup
const FONTS = {};
for (const f of fs.readdirSync(path.join(__dirname, 'fonts'))) if (/^[a-z0-9-]+\.woff2$/.test(f)) FONTS[f] = fs.readFileSync(path.join(__dirname, 'fonts', f));
const html = page.toString();

// ---- allowed label values, taken from the page itself so labels stay bounded ----
const TABS = new Set([...html.matchAll(/mkTab\('([a-z]+)'/g)].map(m => m[1]));
const ITEMS = new Set([...html.matchAll(/\{ id: '([a-z0-9-]{1,32})', title:/g)].map(m => m[1])); // tutorial + challenge ids
const KINDS = new Set(['slider', 'button', 'graph', 'toggle']);
const MAX_STEP = 20;

// ---- metric store ----
const HELP = {
  wave_page_views_total: ['counter', 'Page loads'],
  wave_active_users: ['gauge', 'Distinct visitors seen within the time window (since server start)'],
  wave_tab_views_total: ['counter', 'Times each tab was opened'],
  wave_interactions_total: ['counter', 'User interactions per tab (slider moves, button clicks, graph drags, toggles)'],
  wave_tutorial_started_total: ['counter', 'Guided tutorials started'],
  wave_tutorial_completed_total: ['counter', 'Guided tutorials finished'],
  wave_tutorial_steps_completed_total: ['counter', 'Tutorial steps completed'],
  wave_hints_total: ['counter', 'Hint / Show-me clicks'],
  wave_quiz_answers_total: ['counter', 'Quiz answer attempts'],
  wave_quizzes_completed_total: ['counter', 'Quizzes answered correctly'],
  wave_challenge_started_total: ['counter', 'Challenges started'],
  wave_challenge_solved_total: ['counter', 'Challenges solved'],
  wave_challenge_given_up_total: ['counter', 'Challenges given up'],
};
const series = new Map(); // key -> { name, labels, v }
function inc(name, labels = {}) {
  const key = name + JSON.stringify(labels);
  let s = series.get(key);
  if (!s) { if (series.size >= 800) return; s = { name, labels, v: 0 }; series.set(key, s); }
  s.v += 1;
}
inc('wave_page_views_total'); series.get('wave_page_views_total{}').v = 0; // always present

// active users: visitor id -> last seen (ms). In memory only, never logged.
const seen = new Map();
const WINDOWS = { '5m': 5 * 60e3, '1h': 3600e3, '24h': 86400e3 };

function esc(v) { return String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n'); }
function renderMetrics() {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > WINDOWS['24h']) seen.delete(k);
  const lines = [], byName = new Map();
  for (const s of series.values()) { if (!byName.has(s.name)) byName.set(s.name, []); byName.get(s.name).push(s); }
  for (const name of Object.keys(HELP)) {
    const [type, help] = HELP[name];
    lines.push(`# HELP ${name} ${help}`, `# TYPE ${name} ${type}`);
    if (name === 'wave_active_users') {
      for (const [w, ms] of Object.entries(WINDOWS)) { let n = 0; for (const t of seen.values()) if (now - t <= ms) n++; lines.push(`${name}{window="${w}"} ${n}`); }
      continue;
    }
    for (const s of byName.get(name) || []) {
      const l = Object.entries(s.labels).map(([k, v]) => `${k}="${esc(v)}"`).join(',');
      lines.push(`${name}${l ? `{${l}}` : ''} ${s.v}`);
    }
  }
  return lines.join('\n') + '\n';
}

// ---- event handling ----
const isItem = id => typeof id === 'string' && ITEMS.has(id);
const isStep = s => Number.isInteger(s) && s >= 0 && s <= MAX_STEP;
function handle(e) {
  if (!e || typeof e !== 'object') return;
  switch (e.t) {
    case 'pageview': inc('wave_page_views_total'); break;
    case 'tab': if (TABS.has(e.tab)) inc('wave_tab_views_total', { tab: e.tab }); break;
    case 'act': if (TABS.has(e.tab) && KINDS.has(e.k)) inc('wave_interactions_total', { tab: e.tab, kind: e.k }); break;
    case 'tut_start': if (isItem(e.id)) inc('wave_tutorial_started_total', { tutorial: e.id }); break;
    case 'tut_done': if (isItem(e.id)) inc('wave_tutorial_completed_total', { tutorial: e.id }); break;
    case 'tut_step': if (isItem(e.id) && isStep(e.s)) inc('wave_tutorial_steps_completed_total', { tutorial: e.id, step: String(e.s + 1) }); break;
    case 'hint': if (isItem(e.id) && (e.k === 'hint' || e.k === 'show')) inc('wave_hints_total', { item: e.id, kind: e.k }); break;
    case 'quiz':
      if (isItem(e.id) && isStep(e.s)) {
        const quiz = `${e.id}:${e.s + 1}`;
        inc('wave_quiz_answers_total', { quiz, result: e.ok ? 'correct' : 'wrong' });
        if (e.ok) inc('wave_quizzes_completed_total', { quiz, first_try: e.first ? 'yes' : 'no' });
      }
      break;
    case 'ch_start': if (isItem(e.id)) inc('wave_challenge_started_total', { challenge: e.id }); break;
    case 'ch_solved': if (isItem(e.id)) inc('wave_challenge_solved_total', { challenge: e.id }); break;
    case 'ch_giveup': if (isItem(e.id)) inc('wave_challenge_given_up_total', { challenge: e.id }); break;
    // 'ping' only refreshes the active-user timestamp
  }
}

function readBody(req, limit, cb) {
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > limit) { req.destroy(); return; } chunks.push(c); });
  req.on('end', () => cb(Buffer.concat(chunks).toString()));
}

// ---- app server ----
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'POST' && url === '/api/events') {
    return readBody(req, 16 * 1024, body => {
      try {
        const data = JSON.parse(body);
        if (typeof data.v === 'string' && /^[a-z0-9-]{8,40}$/i.test(data.v) && seen.size < 100000) seen.set(data.v, Date.now());
        if (Array.isArray(data.e)) data.e.slice(0, 60).forEach(handle);
      } catch (e) { /* ignore malformed */ }
      res.writeHead(204); res.end();
    });
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && (url === '/' || url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : page);
  }
  const font = url.startsWith('/fonts/') && FONTS[url.slice(7)];
  if (font && (req.method === 'GET' || req.method === 'HEAD')) {
    res.writeHead(200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=604800' });
    return res.end(req.method === 'HEAD' ? undefined : font);
  }
  if (url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
}).listen(PORT, () => console.log(`Wave Visualizer on :${PORT} (metrics on :${METRICS_PORT}); tracking ${TABS.size} tabs, ${ITEMS.size} tutorials/challenges`));

// ---- metrics server (separate port, scraped by Prometheus) ----
http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/metrics') { res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' }); return res.end(renderMetrics()); }
  res.writeHead(404); res.end();
}).listen(METRICS_PORT);
