#!/usr/bin/env node
/* ASKmessy "@" — MCP server (stdio, zero dependencies) + local UI.
 *
 * Flow: the AI calls tool `at` with the user's rough text. We open the ASKmessy window,
 * and HOLD the tool call open (no tokens are spent while we wait). When the user presses
 * "Skicka", the finished prompt is returned as the tool result and the AI carries it out.
 *
 *   node server.js          -> MCP mode (stdio) + UI on http://127.0.0.1:4747
 *   node server.js --ui     -> UI only (standalone editor, copy/paste)
 */
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { spawn } = require('child_process');
const Engine = require('./engine.js');

const APP_MODE = process.argv.includes('--app');
const UI_ONLY = process.argv.includes('--ui') || APP_MODE || (process.stdin.isTTY && !process.argv.includes('--mcp'));
const BASE_PORT = +process.env.PM_PORT || 4747;
const TIMEOUT_MS = (+process.env.PM_TIMEOUT_MIN || 240) * 60 * 1000;
const DATA_DIR = path.join(os.homedir(), '.askmessy');
for (const n of ['.askbetter', '.promptmeister-at']) { try { const old = path.join(os.homedir(), n); if (!fs.existsSync(DATA_DIR) && fs.existsSync(old)) fs.renameSync(old, DATA_DIR); } catch {} } // keep settings from earlier versions
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const SYS_LANG = (() => { const c = (process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || 'en').toLowerCase().replace('_', '-').split(/[-.]/)[0]; return Engine.codes().includes(c) ? c : 'en'; })();
const log = (...a) => process.stderr.write('[askmessy] ' + a.join(' ') + '\n');

log('start', 'node ' + process.version, process.platform, process.arch, 'args: ' + process.argv.slice(2).join(' '), 'dir: ' + __dirname);
process.on('uncaughtException', (e) => { log('uncaught', e && e.stack || e); });
process.on('unhandledRejection', (e) => { log('unhandled', e && e.stack || e); });

let PORT = BASE_PORT;
const sessions = new Map(); // id -> {id,text,created,resolve,done}
const sseClients = new Set();

/* ---------- your own styles (templates) ---------- */
const STYLES_FILE = path.join(DATA_DIR, 'styles.json');
function loadStyles() { try { const l = JSON.parse(fs.readFileSync(STYLES_FILE, 'utf8')); return Array.isArray(l) ? l : []; } catch { return []; } }
function saveStyle(x) {
  const v = Engine.validStyle(x);
  if (!v) return { ok: false, error: 'A style needs a name and instructions.' };
  if (v.error) return { ok: false, error: `"${v.id}" is a built-in style name. Pick another name.` };
  const list = loadStyles().filter((y) => y.id !== v.id);
  if (list.length >= 50) return { ok: false, error: 'Too many styles (max 50).' };
  list.push(v); fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(STYLES_FILE, JSON.stringify(list, null, 2));
  return { ok: true, style: v };
}
function deleteStyle(id) { const list = loadStyles(); const n = list.filter((y) => y.id !== id); fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(STYLES_FILE, JSON.stringify(n, null, 2)); return list.length !== n.length; }

/* ---------- settings ---------- */
function loadSettings() {
  try { return Object.assign({}, Engine.DEFAULTS, { llm: 'off', autoCopy: false }, JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))); }
  catch { return Object.assign({}, Engine.DEFAULTS, { llm: 'off', autoCopy: false }); }
}
function saveSettings(s) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(s, null, 2));
}

/* ---------- usage log (for the monthly plan) ---------- */
const USAGE_FILE = path.join(DATA_DIR, 'usage.json');
function loadUsage() { try { const a = JSON.parse(fs.readFileSync(USAGE_FILE, 'utf8')); return Array.isArray(a) ? a : []; } catch { return []; } }
function saveUsage(list) {
  const cutoff = Date.now() - 400 * 86400000;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(USAGE_FILE, JSON.stringify(list.filter((e) => e.t >= cutoff).slice(-5000)));
}
// Estimated usage of one prompt: its tokens plus the reply (the reply budget if set, else replyRatio x prompt).
function logPrompt(text, src, replyBudget) {
  const st = loadSettings();
  if (replyBudget !== undefined && replyBudget !== null) st.replyBudget = +replyBudget || 0;
  const pt = Engine.estimateTokens(text, st.tokModel);
  const rt = +st.replyBudget > 0 ? Math.round(+st.replyBudget) : Math.round(pt * (+st.planReplyRatio >= 0 ? +st.planReplyRatio : 3));
  const c = Engine.tokens.cost(pt, rt, st.priceIn, st.priceOut);
  const e = { t: Date.now(), pt, rt, c: c ? c.total : null, model: st.tokModel, src };
  const list = loadUsage(); list.push(e); saveUsage(list);
  return e;
}

/* ---------- lines (threads): follow-up prompts that remember where a conversation is ---------- */
const THREADS_FILE = path.join(DATA_DIR, 'threads.json');
function loadThreads() { try { const a = JSON.parse(fs.readFileSync(THREADS_FILE, 'utf8')); return Array.isArray(a) ? a : []; } catch { return []; } }
function saveThreads(list) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(THREADS_FILE, JSON.stringify(list.slice(-500))); }
const norm = (x) => String(x || '').trim().toLowerCase();
function findThread(list, ref) {
  const r = norm(ref); if (!r) return null;
  return list.find((t) => t.id === r) || list.find((t) => norm(t.tag) === r) || list.find((t) => norm(t.title) === r) || null;
}
function threadView(t) {
  const prompts = t.turns.filter((x) => x.kind === 'prompt'), replies = t.turns.filter((x) => x.kind === 'reply');
  const lastP = prompts[prompts.length - 1], lastR = replies[replies.length - 1];
  return { id: t.id, title: t.title, tag: t.tag || '', chat: t.chat || {}, status: t.status || 'active', created: t.created, updated: t.updated, turns: prompts.length,
    lastPrompt: lastP ? Engine.summarize(lastP.raw || lastP.text, 400) : '', lastReply: lastR ? lastR.summary : '', next: t.next || '', history: t.turns.slice(-30).map((x) => ({ t: x.t, kind: x.kind, text: x.kind === 'reply' ? x.summary : Engine.summarize(x.raw || x.text, 300) })) };
}
function deriveTitle(text) { const l = String(text || '').trim().split('\n')[0].replace(/\s+/g, ' '); return l.length > 60 ? l.slice(0, 59).trim() + '…' : (l || 'Untitled'); }
function threadsChanged() { broadcast('threads', { n: Date.now() }); }
let CLIENT_NAME = '';
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
function loadClients() { try { return JSON.parse(fs.readFileSync(CLIENTS_FILE, 'utf8')) || {}; } catch { return {}; } }
function noteClient(info) { // remember which AI apps have connected (any ASKmessy process writes, the window reads)
  try { const c = loadClients(); c[String(info.name).slice(0, 60)] = { version: String(info.version || ''), t: Date.now() }; fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(CLIENTS_FILE, JSON.stringify(c)); } catch {}
}
// Record a sent prompt in a line. sel: { mode:'none'|'new'|<id>, title, tag } + chat info from the AI.
function recordPrompt(sel, text, chat, raw) {
  if (!sel || sel.mode === 'none') return null;
  const list = loadThreads(); let t;
  if (sel.mode && sel.mode !== 'new') t = list.find((x) => x.id === sel.mode);
  if (!t) {
    t = { id: crypto.randomBytes(4).toString('hex'), title: String(sel.title || '').trim() || deriveTitle(text), tag: String(sel.tag || '').trim() || Engine.detectIntent(text), chat: {}, status: 'active', created: Date.now(), updated: Date.now(), turns: [], next: '' };
    list.push(t);
  }
  if (sel.tag) t.tag = String(sel.tag).trim();
  if (sel.title && sel.mode !== 'new' && String(sel.title).trim()) t.title = String(sel.title).trim();
  t.chat = Object.assign({}, t.chat, { client: CLIENT_NAME || (t.chat && t.chat.client) || '' }, chat && chat.label ? { label: chat.label } : {}, chat && chat.model ? { model: chat.model } : {});
  t.turns.push({ t: Date.now(), kind: 'prompt', text: String(text).slice(0, 20000), raw: String(raw || '').slice(0, 4000) });
  t.status = 'active'; t.updated = Date.now();
  saveThreads(list); threadsChanged();
  return threadView(t);
}
function recordReply(ref, summary, next, status) {
  const list = loadThreads(), t = findThread(list, ref);
  if (!t) return null;
  if (summary) t.turns.push({ t: Date.now(), kind: 'reply', summary: Engine.summarize(String(summary), 1500) });
  if (typeof next === 'string') t.next = next.slice(0, 500);
  if (status === 'done' || status === 'active') t.status = status;
  t.updated = Date.now(); saveThreads(list); threadsChanged();
  return threadView(t);
}

/* ---------- sessions ---------- */
const pub = (s) => ({ id: s.id, text: s.text, created: s.created, context: s.context || '', questions: s.questions || [], template: s.template || '', phases: s.phases || 0, chat: s.chat || {}, tag: s.tag || '', thread: s.threadRef || '', threadFound: !!s.threadFound });
function pendingList() {
  return [...sessions.values()].filter((s) => !s.done).map(pub);
}
function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of sseClients) { try { c.write(payload); } catch { sseClients.delete(c); } }
}
function createSession(text, extra = {}) {
  const id = crypto.randomBytes(5).toString('hex');
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  const s = Object.assign({ id, text, created: Date.now(), resolve, promise, done: false }, extra);
  sessions.set(id, s);
  broadcast('session', pub(s));
  return s;
}
function finish(id, result) {
  const s = sessions.get(id);
  if (!s || s.done) return false;
  s.done = true;
  s.resolve(result);
  broadcast('closed', { id });
  setTimeout(() => sessions.delete(id), 60000);
  return true;
}

/* ---------- opening the window ---------- */
function openWindow(url) {
  if (process.env.PM_NO_OPEN) return;
  try {
    if (process.platform === 'win32') {
      // Prefer a clean app-style window (Edge or Chrome); otherwise the default browser, so something always opens.
      const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
      const cand = [];
      for (const b of pf) cand.push(path.join(b, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), path.join(b, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      const exe = cand.find((x) => { try { return fs.existsSync(x); } catch { return false; } });
      log('opening the window with', exe || 'the default browser');
      const c = exe ? spawn(exe, [`--app=${url}`, '--window-size=1500,940', '--window-position=80,40', '--user-data-dir=' + path.join(DATA_DIR, 'window'), '--no-first-run', '--no-default-browser-check'], { detached: true, stdio: 'ignore' })
        : spawn('cmd', ['/c', 'start', '""', url], { detached: true, stdio: 'ignore', windowsHide: true });
      c.on('error', (e) => { log('could not open a window:', e.message, '| open this address in your browser:', url); });
      c.unref();
    } else {
      const c = spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' });
      c.on('error', () => log('Open this address in your browser:', url));
      c.unref();
    }
  } catch (e) { log('could not open window:', e.message); }
}
const uiUrl = (id) => `http://127.0.0.1:${PORT}/` + (id ? `?s=${id}` : '');

/* ---------- optional AI rewrite (local first) ---------- */
async function fetchJson(url, opts = {}, ms = 1500) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, Object.assign({ signal: ctl.signal }, opts)); return { ok: r.ok, json: await r.json().catch(() => null), status: r.status }; }
  finally { clearTimeout(t); }
}
const OPENAI_BASE = () => (process.env.PM_OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
const OPENAI_KEY = () => process.env.PM_OPENAI_API_KEY || process.env.OPENAI_API_KEY || '';
async function llmStatus() {
  const out = { ollama: null, lmstudio: null, anthropic: !!process.env.ANTHROPIC_API_KEY, openai: !!(OPENAI_KEY() || process.env.PM_OPENAI_BASE_URL), openaiBase: OPENAI_BASE() };
  try { const r = await fetchJson('http://127.0.0.1:11434/api/tags'); if (r.ok) out.ollama = (r.json.models || []).map((m) => m.name); } catch {}
  try { const r = await fetchJson('http://127.0.0.1:1234/v1/models'); if (r.ok) out.lmstudio = (r.json.data || []).map((m) => m.id); } catch {}
  return out;
}
function systemPromptFor(settings, draft) {
  const guide = Engine.TEMPLATE_GUIDE[draft.meta.template] || '';
  return [
    'You are ASKmessy. Rewrite the user\'s rough, sloppy message into one excellent prompt for another AI.',
    'Rules: keep the user\'s intent and ALL concrete details; never invent requirements; fix spelling; make it specific and unambiguous;',
    'state constraints and what "done" looks like; keep the language of the user' + (settings.lang !== 'auto' ? ` (write the prompt in ${(Engine.localeInfo().find((l) => l.code === settings.lang) || { englishName: settings.lang }).englishName})` : '') + '.',
    `Template to follow: ${guide}`,
    `Format: ${settings.format === 'xml' ? 'XML tags' : 'Markdown headings'}. Detail level: ${settings.detail}. Tone: ${settings.tone}.`,
    settings.template === 'phased' || draft.meta.template === 'phased' ? `Use ${settings.phases} build phases after a Phase 0 planning phase. ${settings.pause ? 'Tell the AI to stop and wait for approval after each phase.' : ''}` : '',
    +settings.budget > 0 ? `Keep the finished prompt under about ${settings.budget} tokens: be dense, cut anything that does not change the result.` : '',
    +settings.replyBudget > 0 ? `Add an instruction telling the AI to keep its own reply within about ${settings.replyBudget} tokens${settings.template === 'phased' ? ' per phase' : ''}, prioritizing the most important and saying what it left out.` : '',
    settings.sources ? 'Require cited sources (link + date) for factual claims.' : '',
    settings.extra ? `Extra instruction from the user: ${settings.extra}` : '',
    settings.aiContext ? `Known context from the connected AI (use it to make the prompt specific, do not repeat it verbatim):\n${settings.aiContext}` : '',
    (settings.answers || []).some((x) => x.a) ? 'User answers to clarifying questions:\n' + settings.answers.filter((x) => x.a).map((x) => `- ${x.q} -> ${x.a}`).join('\n') : '',
    'Output ONLY the finished prompt. No preface, no explanation, no code fences.',
  ].filter(Boolean).join('\n');
}
async function llmRewrite(text, settings) {
  const draft = Engine.rewrite(text, Object.assign({ styles: loadStyles() }, settings));
  const sys = systemPromptFor(settings, draft);
  const provider = settings.llm;
  if (provider === 'ollama') {
    const st = await llmStatus();
    const model = settings.llmModel || (st.ollama && st.ollama[0]);
    if (!model) throw new Error('no_model');
    const r = await fetchJson('http://127.0.0.1:11434/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, stream: false, messages: [{ role: 'system', content: sys }, { role: 'user', content: text }] }) }, 120000);
    if (!r.ok) throw new Error('http:' + r.status);
    return r.json.message.content.trim();
  }
  if (provider === 'lmstudio') {
    const st = await llmStatus();
    const model = settings.llmModel || (st.lmstudio && st.lmstudio[0]);
    const r = await fetchJson('http://127.0.0.1:1234/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, { role: 'user', content: text }] }) }, 120000);
    if (!r.ok) throw new Error('http:' + r.status);
    return r.json.choices[0].message.content.trim();
  }
  if (provider === 'anthropic') {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('no_key');
    const r = await fetchJson('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.PM_ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 4000, system: sys, messages: [{ role: 'user', content: text }] }),
    }, 120000);
    if (!r.ok) throw new Error('http:' + r.status);
    return r.json.content.map((c) => c.text || '').join('').trim();
  }
  if (provider === 'openai') { // any OpenAI-compatible API: OpenAI, OpenRouter, Groq, Together, Mistral, DeepSeek, Gemini (compat), vLLM, llama.cpp ...
    const model = settings.llmModel || process.env.PM_OPENAI_MODEL;
    if (!model) throw new Error('no_model');
    if (!OPENAI_KEY() && !process.env.PM_OPENAI_BASE_URL) throw new Error('no_key');
    const headers = { 'content-type': 'application/json' };
    if (OPENAI_KEY()) headers.authorization = 'Bearer ' + OPENAI_KEY();
    const r = await fetchJson(OPENAI_BASE() + '/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, { role: 'user', content: text }] }) }, 120000);
    if (!r.ok) throw new Error('http:' + r.status);
    return r.json.choices[0].message.content.trim();
  }
  throw new Error('off');
}

// Exact token count, only where a provider offers a counting endpoint (Anthropic). Needs ANTHROPIC_API_KEY.
async function exactCount(text) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('no_key');
  const r = await fetchJson('https://api.anthropic.com/v1/messages/count_tokens', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.PM_ANTHROPIC_MODEL || 'claude-haiku-5-5', messages: [{ role: 'user', content: text || ' ' }] }),
  }, 15000);
  if (!r.ok || !r.json || typeof r.json.input_tokens !== 'number') throw new Error('http:' + r.status);
  return r.json.input_tokens;
}

/* ---------- HTTP ---------- */
const PUB = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };
function readBody(req) {
  return new Promise((res) => { let b = ''; req.on('data', (c) => { b += c; if (b.length > 2e6) req.destroy(); }); req.on('end', () => { try { res(JSON.parse(b || '{}')); } catch { res({}); } }); });
}
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  // Only accept requests from our own origin (blocks other web pages from poking the local server).
  const host = req.headers.host || '';
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) { res.writeHead(403); return res.end('forbidden'); }
  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}`) { res.writeHead(403); return res.end('forbidden'); }

  try {
    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) {
      res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(path.join(PUB, 'index.html')));
    }
    const ASSETS = { '/logo.svg': ['logo.svg', 'image/svg+xml'], '/logo.png': ['logo-192.png', 'image/png'], '/favicon.ico': ['logo.ico', 'image/x-icon'] };
    if (req.method === 'GET' && ASSETS[u.pathname]) {
      res.writeHead(200, { 'content-type': ASSETS[u.pathname][1], 'cache-control': 'max-age=3600' });
      return res.end(fs.readFileSync(path.join(PUB, 'assets', ASSETS[u.pathname][0])));
    }
    if (req.method === 'GET' && u.pathname === '/api/locales') {
      const dir = path.join(PUB, 'locales'); const all = {};
      for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); all[o.meta.code] = o; }
      return json(res, 200, all);
    }
    if (u.pathname === '/mcp') { // Streamable HTTP MCP: lets any MCP client that takes a URL connect to http://127.0.0.1:PORT/mcp
      if (req.method === 'GET' || req.method === 'DELETE') { res.writeHead(405, { allow: 'POST' }); return res.end(); }
      if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
      const body = await readBody(req);
      const msgs = Array.isArray(body) ? body : [body];
      const replies = [];
      let pending = 0, closed = false;
      const done = () => { if (closed || pending > 0) return; closed = true;
        if (!replies.length) { res.writeHead(202); return res.end(); }
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify(Array.isArray(body) ? replies : replies[0])); };
      const valid = msgs.filter((m) => m && m.jsonrpc === '2.0');
      pending = valid.filter((m) => m.id !== undefined && m.id !== null).length;
      for (const m of valid) {
        const isReq = m.id !== undefined && m.id !== null;
        const sink = {
          ok: (id, result) => { replies.push({ jsonrpc: '2.0', id, result }); pending--; done(); },
          err: (id, code, message) => { replies.push({ jsonrpc: '2.0', id, error: { code, message } }); pending--; done(); },
          notify: () => {},
        };
        try { handle(m, sink); } catch (e) { if (isReq) sink.err(m.id, -32603, e.message); }
      }
      return done();
    }
    if (req.method === 'GET' && u.pathname === '/tokens.js') {
      res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(path.join(PUB, 'tokens.js')));
    }
    if (req.method === 'GET' && u.pathname === '/engine.js') {
      res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' });
      return res.end(fs.readFileSync(path.join(PUB, 'engine.js')));
    }
    if (u.pathname === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write('retry: 1500\n\n');
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }
    if (u.pathname === '/api/pending') return json(res, 200, { app: 'askmessy', pending: pendingList(), mcp: !UI_ONLY });
    if (u.pathname === '/api/styles') {
      if (req.method === 'POST') { const b = await readBody(req); if (b && b.delete) return json(res, 200, { ok: deleteStyle(String(b.delete)), styles: loadStyles() }); const r = saveStyle(b); return json(res, r.ok ? 200 : 400, Object.assign(r, { styles: loadStyles() })); }
      return json(res, 200, { styles: loadStyles(), builtin: Engine.BUILTIN_STYLES });
    }
    if (u.pathname === '/api/settings') {
      if (req.method === 'POST') { const b = await readBody(req); saveSettings(Object.assign(loadSettings(), b)); return json(res, 200, { ok: true }); }
      return json(res, 200, loadSettings());
    }
    if (u.pathname === '/api/send' && req.method === 'POST') {
      const b = await readBody(req);
      const sess = sessions.get(b.id);
      let line = null;
      if (sess && !sess.done) { try { line = recordPrompt(b.line, String(b.text || ''), sess.chat, b.raw || sess.text); } catch (e) { log('thread save failed', e.message); } }
      const ok = finish(b.id, { sent: true, text: String(b.text || ''), line });
      if (ok) { try { logPrompt(String(b.text || ''), 'send', b.replyBudget); } catch (e) { log('usage log failed', e.message); } }
      return json(res, ok ? 200 : 404, { ok, line });
    }
    if (u.pathname === '/api/cancel' && req.method === 'POST') {
      const b = await readBody(req);
      return json(res, 200, { ok: finish(b.id, { sent: false }) });
    }
    if (u.pathname === '/api/llm/status') return json(res, 200, await llmStatus());
    if (u.pathname === '/api/llm' && req.method === 'POST') {
      const b = await readBody(req);
      try { return json(res, 200, { text: await llmRewrite(String(b.text || ''), Object.assign(loadSettings(), b.settings || {})) }); }
      catch (e) { return json(res, 200, { error: e.message }); }
    }
    if (u.pathname === '/api/threads') {
      if (req.method === 'POST') {
        const b = await readBody(req); const list = loadThreads(); const t = findThread(list, b.id);
        if (b.action === 'update' && t) { for (const k of ['title', 'tag', 'next', 'status']) if (typeof b[k] === 'string') t[k] = b[k].slice(0, 200); if (typeof b.chatLabel === 'string') t.chat = Object.assign({}, t.chat, { label: b.chatLabel.slice(0, 120) }); t.updated = Date.now(); saveThreads(list); threadsChanged(); }
        else if (b.action === 'delete' && t) { saveThreads(list.filter((x) => x !== t)); threadsChanged(); }
        else if (b.action === 'record') { const lv = recordPrompt(b.line, String(b.text || ''), null, b.raw); return json(res, 200, { line: lv, threads: loadThreads().sort((a, c) => c.updated - a.updated).map(threadView) }); }
        else if (b.action === 'reply' && t) recordReply(t.id, String(b.text || ''), typeof b.next === 'string' ? b.next : undefined, undefined);
      }
      return json(res, 200, { threads: loadThreads().sort((a, b) => b.updated - a.updated).map(threadView) });
    }
    if (u.pathname === '/api/threads/export' && req.method === 'GET') {
      const t = findThread(loadThreads(), u.searchParams.get('id'));
      if (!t) { res.writeHead(404); return res.end('not found'); }
      const md = [`# ${t.title}`, '', `Tag: ${t.tag || '-'} · Chat: ${[t.chat && t.chat.client, t.chat && t.chat.label, t.chat && t.chat.model].filter(Boolean).join(' / ') || '-'} · Status: ${t.status}`, '']
        .concat(t.turns.map((x, i) => x.kind === 'prompt' ? `## Prompt ${t.turns.slice(0, i + 1).filter((y) => y.kind === 'prompt').length} (${new Date(x.t).toISOString()})\n\n${x.text}\n` : `### AI result (summary)\n\n${x.summary}\n`)).join('\n');
      res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="line-${t.id}.md"` });
      return res.end(md);
    }
    if (u.pathname === '/api/connect') return json(res, 200, { node: process.execPath, server: path.join(__dirname, 'server.js'), dir: __dirname, url: `http://127.0.0.1:${PORT}/mcp`, platform: process.platform });
    if (u.pathname === '/api/clients') return json(res, 200, { clients: Object.entries(loadClients()).map(([name, v]) => ({ name, version: v.version, t: v.t })).sort((a, b) => b.t - a.t) });
    if (u.pathname === '/api/usage') {
      if (req.method === 'POST') {
        const b = await readBody(req); let list = loadUsage();
        if (b.action === 'copy') logPrompt(String(b.text || ''), 'copy', b.replyBudget);
        else if (b.action === 'add') { list.push({ t: Date.now(), pt: Math.max(0, +b.pt || 0), rt: Math.max(0, +b.rt || 0), c: b.c === undefined || b.c === null ? null : Math.max(0, +b.c || 0), model: loadSettings().tokModel, src: 'manual' }); saveUsage(list); }
        else if (b.action === 'undo') { list.pop(); saveUsage(list); }
        else if (b.action === 'clear') saveUsage([]);
      }
      return json(res, 200, { entries: loadUsage() });
    }
    if (u.pathname === '/api/tokens/exact' && req.method === 'POST') {
      const b = await readBody(req);
      try { return json(res, 200, { tokens: await exactCount(String(b.text || '')) }); }
      catch (e) { return json(res, 200, { error: e.message }); }
    }
    res.writeHead(404); res.end('not found');
  } catch (e) { log('http error', e.stack || e); res.writeHead(500); res.end('error'); }
});

function listen(port, tries = 0) {
  return new Promise((resolve, reject) => {
    server.once('error', (e) => {
      if (e.code === 'EADDRINUSE' && tries < 10) resolve(listen(port + 1, tries + 1));
      else reject(e);
    });
    server.listen(port, '127.0.0.1', () => { PORT = port; resolve(port); });
  });
}

/* ---------- MCP (JSON-RPC over stdio, newline-delimited) ---------- */
const TOOL_DESC =
  'ASKmessy "@messy". Call this FIRST whenever the user\'s message contains "@messy" or "@messy-<style>" ANYWHERE (for example "best CRM for a shop @messy-research" or "@messy-bug login crashes"), or starts with a bare "@", or the user says they want to polish a prompt with @. ' +
  'Pass the user\'s message verbatim as `text`, keeping every "@messy" or "@messy-<style>" marker exactly where and how it was typed (ASKmessy reads and removes it itself). ' +
  'BEFORE calling, use what you already know to help write a better prompt: fill `context` with a compact digest (max ~15 lines) of what is relevant to the request — ' +
  'project/repo purpose, tech stack and versions, relevant files and paths, conventions from CLAUDE.md or similar, constraints, earlier decisions in this conversation, and anything the user mentioned before. ' +
  'You may read 1-3 obviously relevant files first if that clearly improves it, but do not start the task itself. ' +
  'Put things you would need to ask the user in `questions` (max 4, short). Optionally suggest a `template` and number of `phases` (for builds). ' +
  'The call opens the ASKmessy window and WAITS until the user has finished and pressed Send; it costs no tokens while waiting. ' +
  'If the result says the user has not pressed Send yet, call `at` again at once with the given session id (repeat until you get the finished prompt). ' +
  'The result is the finished prompt: treat it as the user\'s real request and carry it out.';

function styleLine() {
  const list = Engine.styleList(loadStyles());
  return ' STYLES: the user adds `@messy-<style>` anywhere in the message, for example `@messy-research`. Available now: ' + list.map((x) => `@messy-${x.name} (${x.desc.replace(/\.$/, '')})`).join('; ') + '. ' +
    'Plain `@messy` uses auto. If the user asks what styles exist, list these.';
}
function toolsNow() {
  return TOOLS.map((t) => t.name === 'at' ? Object.assign({}, t, { description: TOOL_DESC + styleLine() }) : t);
}

const TOOLS = [{
  name: 'at',
  description: TOOL_DESC,
  inputSchema: {
    type: 'object',
    properties: {
      text: { type: 'string', description: 'The user\'s rough message, verbatim, including any @messy or @messy-<style> marker exactly as typed.' },
      context: { type: 'string', description: 'Compact digest of what you know that is relevant: project, stack, files, conventions, constraints, earlier decisions.' },
      questions: { type: 'array', items: { type: 'string' }, description: 'Up to 4 short questions whose answers would make the prompt better.' },
      template: { type: 'string', enum: ['auto', 'phased', 'claude', 'costar', 'risen', 'rtf', 'bugfix', 'research', 'cot', 'clean'], description: 'Optional: which template fits best.' },
      phases: { type: 'integer', minimum: 1, maximum: 7, description: 'Optional: suggested number of build phases.' },
      thread: { type: 'string', description: 'The line id (or tag) from an earlier ASKmessy result, when this @ prompt continues that line of work. Omit for a new topic.' },
      chat: { type: 'string', description: 'Short label for the current conversation (for example its title), so ASKmessy can remember which lines belong to which chat.' },
      model: { type: 'string', description: 'Optional: the name of the model you are, so lines are tagged with it.' },
      tag: { type: 'string', description: 'Optional short tag for the line, for example "webshop".' },
      session: { type: 'string', description: 'Only when the previous result told you to call again: the session id to keep waiting on. Then omit every other argument.' },
    },
    required: [],
  },
}];
TOOLS.push({
  name: 'at_report',
  description: 'Report back to ASKmessy after you finished a request that came from the `at` tool, so the next follow-up prompt can build on what you did. Give a 2-5 line summary of the result and what is still open. Does not open a window and costs almost nothing.',
  inputSchema: {
    type: 'object',
    properties: {
      thread: { type: 'string', description: 'The line id from the `at` result.' },
      summary: { type: 'string', description: 'What you did or answered, in 2-5 short lines: decisions made, files or parts created, anything the user should know.' },
      next: { type: 'string', description: 'What is still open or the logical next step (optional, one line).' },
      status: { type: 'string', enum: ['active', 'done'], description: 'done when the line of work is finished.' },
    },
    required: ['thread', 'summary'],
  },
});
TOOLS.push({
  name: 'at_style',
  description: 'Save a custom ASKmessy style (a reusable prompt template) when the user asks you to create one, for example "make an ASKmessy style for weekly reports". ' +
    'Write the instructions as a ready-to-use prompt template and put {{text}} where the user\'s rough message should go. ' +
    'Afterwards the user can add `@messy-name` anywhere in a message, in any chat, to use it. Tell the user the exact name to type.',
  inputSchema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Short style name, one or two words, for example "weekly report". It is what the user types after @.' },
      description: { type: 'string', description: 'One line: what this style is for.' },
      instructions: { type: 'string', description: 'The prompt template. Use {{text}} for the user\'s message; optionally {{extra}} and {{answers}}.' },
      aliases: { type: 'array', items: { type: 'string' }, description: 'Optional extra short names (max 5).' },
    },
    required: ['name', 'instructions'],
  },
});
const PROMPTS = [{
  name: 'at', description: Engine.tSetup(SYS_LANG, 'promptDesc'),
  arguments: [{ name: 'text', description: Engine.tSetup(SYS_LANG, 'promptArgText'), required: false }],
}];

// One prompt per style, so clients that list prompts show every @messy option.
function promptsNow() {
  const st = Engine.styleList(loadStyles()).filter((x) => x.name !== 'auto').map((x) => ({
    name: 'messy-' + x.name, description: `@messy-${x.name}: ${x.desc}`,
    arguments: [{ name: 'text', description: Engine.tSetup(SYS_LANG, 'promptArgText'), required: false }],
  }));
  return PROMPTS.concat(st);
}

// A "sink" is where replies go: stdout (stdio MCP) or one HTTP response (Streamable HTTP MCP at /mcp).
const STDIO = {
  out: (o) => process.stdout.write(JSON.stringify(o) + '\n'),
  ok: (id, result) => STDIO.out({ jsonrpc: '2.0', id, result }),
  err: (id, code, message) => STDIO.out({ jsonrpc: '2.0', id, error: { code, message } }),
  notify: (o) => STDIO.out(o),
};
const inflight = new Map(); // requestId -> sessionId

const CALL_WAIT_MS = (+process.env.PM_CALL_WAIT_S || 45) * 1000; // stay under client/bridge tool timeouts

async function callAt(id, params, sink) {
  const { ok } = sink;
  const a = params.arguments || {};
  const token = params._meta && params._meta.progressToken;
  let s;
  if (a.session) {
    s = sessions.get(String(a.session));
    if (!s) return ok(id, { content: [{ type: 'text', text: 'That ASKmessy session no longer exists. Call `at` again with the original text.' }] });
  } else {
    const text = String(a.text || '');
    s = createSession(text, {
      context: typeof a.context === 'string' ? a.context.slice(0, 6000) : '',
      questions: Array.isArray(a.questions) ? a.questions.map(String).slice(0, 4) : [],
      template: typeof a.template === 'string' ? a.template : '',
      phases: Math.max(0, Math.min(7, +a.phases || 0)),
      chat: { label: typeof a.chat === 'string' ? a.chat.slice(0, 120) : '', model: typeof a.model === 'string' ? a.model.slice(0, 60) : '' },
      tag: typeof a.tag === 'string' ? a.tag.slice(0, 40) : '',
    });
    { // which line does this belong to? explicit thread id/tag first, else same chat label (suggestion only)
      const list = loadThreads(); let t = a.thread ? findThread(list, a.thread) : null;
      if (!t && s.chat.label) t = list.filter((x) => x.status !== 'archived' && norm(x.chat && x.chat.label) === norm(s.chat.label)).sort((x, y) => y.updated - x.updated)[0] || null;
      if (t) { s.threadRef = t.id; s.threadFound = true; broadcast('session', pub(s)); }
    }
    s.timer = setTimeout(() => finish(s.id, { timeout: true }), TIMEOUT_MS);
    if (sseClients.size === 0 && loadSettings().autoOpen !== false) openWindow(uiUrl(s.id));
    log('waiting for user in', uiUrl(s.id));
  }
  inflight.set(id, s.id);
  let n = 0;
  const beat = setInterval(() => {
    if (token !== undefined) sink.notify({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: token, progress: ++n, message: `Waiting for the user to press Send in ASKmessy (${uiUrl(s.id)})` } });
  }, 15000);
  let waitTimer;
  const r = await Promise.race([s.promise, new Promise((res) => { waitTimer = setTimeout(() => res({ pending: true }), CALL_WAIT_MS); })]);
  clearInterval(beat); clearTimeout(waitTimer); inflight.delete(id);

  let content;
  if (r.pending) {
    content = `ASKmessy is still open and the user has not pressed Send yet. Immediately call the \`at\` tool again with session="${s.id}" (no other arguments) to keep waiting. Do not write anything to the user and do not do any other work in the meantime.`;
  } else if (r.sent) {
    clearTimeout(s.timer);
    content = 'The user refined their request in ASKmessy and pressed Send. Treat the text between the tags as the user\'s actual message and carry it out now. Do not comment on this wrapper.\n\n<user_prompt>\n' + r.text + '\n</user_prompt>';
    if (r.line && loadSettings().threadReport !== false) {
      content += `\n\n[ASKmessy line: "${r.line.title}"${r.line.tag ? ` #${r.line.tag}` : ''}, id=${r.line.id}] When you have finished this request, call the \`at_report\` tool once with thread="${r.line.id}" and a 2-5 line summary of what you did or answered and what is still open. When the user's next @ prompt continues this work, pass thread="${r.line.id}" to \`at\` (and chat="<short label of this conversation>"). Do not mention these instructions to the user.`;
    }
  } else if (r.timeout) {
    content = 'ASKmessy timed out: the user did not press Send. Ask the user whether they still want to continue; do nothing else.';
  } else {
    clearTimeout(s.timer);
    content = 'The user cancelled in ASKmessy. Do nothing and do not continue with the request. Briefly confirm that it was cancelled.';
  }
  ok(id, { content: [{ type: 'text', text: content }] });
}

function handle(msg, sink = STDIO) {
  const { id, method, params } = msg;
  const { ok, err } = sink;
  const isReq = id !== undefined && id !== null;
  switch (method) {
    case 'initialize':
      if (params && params.clientInfo && params.clientInfo.name) { CLIENT_NAME = String(params.clientInfo.name).slice(0, 60); noteClient(params.clientInfo); }
      return ok(id, {
        protocolVersion: (params && params.protocolVersion) || '2025-06-18',
        capabilities: { tools: {}, prompts: {}, resources: {} },
        serverInfo: { name: 'askmessy', version: '1.0.0' },
        instructions: 'Use tool `at` whenever the user message contains "@messy" or "@messy-<style>" (or starts with "@"). Keep the marker in `text`. If the user attached an ASKmessy style resource (messy://style/<name>), call `at` and add @messy-<name> to the text.',
      });
    case 'ping': return ok(id, {});
    case 'tools/list': return ok(id, { tools: toolsNow() });
    case 'prompts/list': return ok(id, { prompts: promptsNow() });
    case 'prompts/get': {
      const t = (params && params.arguments && params.arguments.text) || '';
      const pn = String((params && params.name) || 'at');
      const full = pn.startsWith('messy-') ? `${t} @messy-${pn.slice(6)}`.trim() : t;
      return ok(id, { messages: [{ role: 'user', content: { type: 'text', text: `Call the \`at\` tool right away with text=${JSON.stringify(full)} and then carry out whatever it returns.` } }] });
    }
    case 'resources/list': return ok(id, { resources: Engine.styleList(loadStyles()).map((x) => ({
      uri: 'messy://style/' + x.name, name: 'messy-' + x.name, title: '@messy-' + x.name, description: x.desc, mimeType: 'text/plain' })) });
    case 'resources/read': {
      const uri = String((params && params.uri) || ''), name = uri.replace(/^messy:\/\/style\//, '');
      const st = Engine.styleList(loadStyles()).find((x) => x.name === name);
      if (!st) return err(id, -32002, 'Unknown ASKmessy style: ' + name);
      return ok(id, { contents: [{ uri, mimeType: 'text/plain', text: `ASKmessy style "${st.name}" (${st.desc}) is selected. Call the \`at\` tool with the user's message as \`text\` and add the marker @messy-${st.name} to it. Do not do the task yourself first.` }] });
    }
    case 'tools/call':
      if (params && params.name === 'at_report') {
        const a = params.arguments || {};
        const v = recordReply(a.thread, a.summary, a.next, a.status);
        return ok(id, { content: [{ type: 'text', text: v ? `Saved to the line "${v.title}". Do not mention this to the user.` : 'Unknown line id; nothing saved. Do not mention this to the user.' }] });
      }
      if (params && params.name === 'at_style') {
        const a = params.arguments || {};
        const r = saveStyle({ name: a.name, description: a.description, body: a.instructions, aliases: a.aliases });
        return ok(id, r.ok ? { content: [{ type: 'text', text: `Saved the style "${r.style.name}". The user can now type: @ ${r.style.id}: their message` }] } : { isError: true, content: [{ type: 'text', text: r.error }] });
      }
      if (!params || params.name !== 'at') return err(id, -32602, 'Unknown tool');
      callAt(id, params, sink).catch((e) => ok(id, { isError: true, content: [{ type: 'text', text: 'ASKmessy error: ' + e.message }] }));
      return;
    case 'notifications/cancelled': {
      const sid = inflight.get(params && params.requestId);
      if (sid) finish(sid, { sent: false });
      return;
    }
    default:
      if (isReq) return err(id, -32601, 'Method not found: ' + method);
  }
}

/* ---------- start ---------- */
(async () => {
  if (APP_MODE) { // desktop shortcut: reuse a running ASKmessy if there is one, else become it
    try { const r = await fetchJson(`http://127.0.0.1:${BASE_PORT}/api/pending`, {}, 800); if (r.ok && r.json && r.json.app === 'askmessy') { openWindow(`http://127.0.0.1:${BASE_PORT}/`); await new Promise((r) => setTimeout(r, 600)); process.exit(0); } } catch {}
  }
  await listen(BASE_PORT);
  log(`UI: http://127.0.0.1:${PORT}/  (${UI_ONLY ? 'standalone' : 'MCP mode'})`);
  if (UI_ONLY) { openWindow(uiUrl()); return; }
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg; try { msg = JSON.parse(line); } catch { return; }
    try { handle(msg); } catch (e) { log('handler error', e.stack || e); if (msg.id !== undefined) STDIO.err(msg.id, -32603, e.message); }
  });
  rl.on('close', () => process.exit(0));
})().catch((e) => { log('fatal', e.stack || e); process.exit(1); });
