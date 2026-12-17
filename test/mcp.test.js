'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 4900 + Math.floor(Math.random() * 90);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function start() {
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), '--mcp'],
    { env: { ...process.env, PM_NO_OPEN: '1', PM_PORT: String(PORT), PM_CALL_WAIT_S: '1', HOME: require('os').tmpdir(), USERPROFILE: require('os').tmpdir() } });
  const got = new Map(); let buf = '';
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.trim()) { const m = JSON.parse(l); if (m.id !== undefined) got.set(m.id, m); } } });
  const send = (o) => p.stdin.write(JSON.stringify(o) + '\n');
  const wait = async (id) => { for (let i = 0; i < 100 && !got.has(id); i++) await sleep(50); return got.get(id); };
  return { p, send, wait };
}

test('MCP handshake, tool call that waits, resumes and returns the sent prompt', async () => {
  const s = start();
  try {
    await sleep(500);
    s.send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
    const init = await s.wait(1);
    assert.ok(init.result.capabilities.tools);
    s.send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const tools = (await s.wait(2)).result.tools;
    assert.strictEqual(tools[0].name, 'at');
    assert.match(tools[0].description, /@messy-research/);
    assert.match(tools[0].description, /STYLES:.*bug.*clean/);
    s.send({ jsonrpc: '2.0', id: 21, method: 'prompts/list' });
    assert.ok((await s.wait(21)).result.prompts.some((x) => x.name === 'messy-research'));
    s.send({ jsonrpc: '2.0', id: 22, method: 'resources/list' });
    const rs = (await s.wait(22)).result.resources;
    assert.ok(rs.some((x) => x.uri === 'messy://style/bug' && x.name === 'messy-bug'));
    s.send({ jsonrpc: '2.0', id: 23, method: 'resources/read', params: { uri: 'messy://style/bug' } });
    assert.match((await s.wait(23)).result.contents[0].text, /@messy-bug/);

    s.send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'at', arguments: { text: 'hello', context: 'ctx', questions: ['Q?'] } } });
    const pending = (await s.wait(3)).result.content[0].text;
    const sid = /session="([a-f0-9]+)"/.exec(pending)[1];

    const base = `http://127.0.0.1:${PORT}`;
    const list = await (await fetch(base + '/api/pending')).json();
    assert.strictEqual(list.pending[0].context, 'ctx');
    assert.deepStrictEqual(list.pending[0].questions, ['Q?']);

    s.send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'at', arguments: { session: sid } } });
    await sleep(150);
    await fetch(base + '/api/send', { method: 'POST', body: JSON.stringify({ id: sid, text: 'FINAL' }) });
    const done = (await s.wait(4)).result.content[0].text;
    assert.match(done, /<user_prompt>\nFINAL\n<\/user_prompt>/);

    // cancel path
    s.send({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'at', arguments: { text: 'x' } } });
    const p2 = (await s.wait(5)).result.content[0].text;
    const sid2 = /session="([a-f0-9]+)"/.exec(p2)[1];
    s.send({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'at', arguments: { session: sid2 } } });
    await sleep(150);
    await fetch(base + '/api/cancel', { method: 'POST', body: JSON.stringify({ id: sid2 }) });
    assert.match((await s.wait(6)).result.content[0].text, /cancelled/i);

    // local-only: foreign origin is refused
    const bad = await fetch(base + '/api/settings', { headers: { origin: 'http://evil.example' } });
    assert.strictEqual(bad.status, 403);
  } finally { s.p.kill(); }
});

test('Streamable HTTP MCP at /mcp works without stdio (any client that takes a URL)', async () => {
  const port = PORT + 100;
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), '--ui'],
    { env: { ...process.env, PM_NO_OPEN: '1', PM_PORT: String(port), PM_CALL_WAIT_S: '1', HOME: require('os').tmpdir(), USERPROFILE: require('os').tmpdir() } });
  const url = `http://127.0.0.1:${port}/mcp`;
  const rpc = async (o) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(o) }); return { status: r.status, body: r.status === 202 ? null : await r.json() }; };
  try {
    await sleep(600);
    const init = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } });
    assert.ok(init.body.result.capabilities.tools);
    assert.strictEqual((await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
    assert.strictEqual((await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).body.result.tools[0].name, 'at');
    const first = await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'at', arguments: { text: 'http hello' } } });
    const sid = /session="([a-f0-9]+)"/.exec(first.body.result.content[0].text)[1];
    const again = rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'at', arguments: { session: sid } } });
    await sleep(150);
    await fetch(`http://127.0.0.1:${port}/api/send`, { method: 'POST', body: JSON.stringify({ id: sid, text: 'FINAL OVER HTTP' }) });
    assert.match((await again).body.result.content[0].text, /FINAL OVER HTTP/);
    assert.strictEqual((await fetch(url)).status, 405);
    const batch = await fetch(url, { method: 'POST', body: JSON.stringify([{ jsonrpc: '2.0', id: 7, method: 'ping' }, { jsonrpc: '2.0', id: 8, method: 'tools/list' }]) });
    assert.strictEqual((await batch.json()).length, 2);
    const evil = await fetch(url, { method: 'POST', headers: { origin: 'http://evil.example' }, body: '{}' });
    assert.strictEqual(evil.status, 403);
  } finally { p.kill(); }
});

test('Lines: follow-ups remember the thread, AI reports back, state flows into the next prompt', async () => {
  const port = PORT + 200, home = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'pm-'));
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), '--ui'],
    { env: { ...process.env, PM_NO_OPEN: '1', PM_PORT: String(port), PM_CALL_WAIT_S: '1', HOME: home, USERPROFILE: home } });
  const url = `http://127.0.0.1:${port}`;
  const rpc = async (o) => (await (await fetch(url + '/mcp', { method: 'POST', body: JSON.stringify(o) })).json());
  const post = async (u, b) => (await fetch(url + u, { method: 'POST', body: JSON.stringify(b) })).json();
  try {
    await sleep(600);
    await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { clientInfo: { name: 'TestClient' } } });
    assert.ok((await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).result.tools.some((t) => t.name === 'at_report'));
    // first prompt starts a new line
    const a = await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'at', arguments: { text: 'build a shop', chat: 'Server shop', model: 'test-model' } } });
    const sid = /session="([a-f0-9]+)"/.exec(a.result.content[0].text)[1];
    const fin = rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'at', arguments: { session: sid } } });
    await sleep(150);
    const sent = await post('/api/send', { id: sid, text: 'FIRST PROMPT', line: { mode: 'new', title: 'Shop', tag: 'webshop' } });
    assert.strictEqual(sent.line.title, 'Shop');
    const txt = (await fin).result.content[0].text;
    assert.match(txt, /FIRST PROMPT/); assert.match(txt, /at_report/);
    const tid = /id=([a-f0-9]+)\]/.exec(txt)[1];
    // the AI reports what it did
    const rep = await rpc({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'at_report', arguments: { thread: tid, summary: 'Made Next.js project with product list.', next: 'payments' } } });
    assert.match(rep.result.content[0].text, /Saved/);
    let list = (await (await fetch(url + '/api/threads')).json()).threads;
    assert.strictEqual(list[0].turns, 1); assert.match(list[0].lastReply, /Next\.js/); assert.strictEqual(list[0].next, 'payments');
    assert.strictEqual(list[0].chat.client, 'TestClient'); assert.strictEqual(list[0].chat.label, 'Server shop'); assert.strictEqual(list[0].tag, 'webshop');
    // follow-up from the same chat is matched to the line automatically
    const b = await rpc({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'at', arguments: { text: 'add stripe', chat: 'Server shop' } } });
    const pend = (await (await fetch(url + '/api/pending')).json()).pending[0];
    assert.strictEqual(pend.thread, tid); assert.strictEqual(pend.threadFound, true);
    // ...and the engine builds a follow-up that carries the AI's result
    const E = require('../engine.js');
    const r = E.rewrite('add stripe', { thread: { title: 'Shop', turns: list[0].turns, lastReply: list[0].lastReply, next: list[0].next } });
    assert.match(r.prompt, /Next\.js project/); assert.match(r.prompt, /<thread>/);
    // explicit thread by tag, export, delete
    const exp = await (await fetch(url + '/api/threads/export?id=' + tid)).text();
    assert.match(exp, /FIRST PROMPT/);
    await post('/api/threads', { action: 'delete', id: tid });
    assert.strictEqual((await (await fetch(url + '/api/threads')).json()).threads.length, 0);
  } finally { p.kill(); }
});

test('Styles: the AI saves a custom style with at_style and it shows up for the user', async () => {
  const port = PORT + 300, home = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'pm-'));
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), '--ui'],
    { env: { ...process.env, PM_NO_OPEN: '1', PM_PORT: String(port), HOME: home, USERPROFILE: home } });
  const url = `http://127.0.0.1:${port}`;
  const rpc = async (o) => (await (await fetch(url + '/mcp', { method: 'POST', body: JSON.stringify(o) })).json());
  try {
    await sleep(600);
    assert.ok((await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools.some((t) => t.name === 'at_style'));
    const ok = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'at_style', arguments: { name: 'Weekly report', instructions: 'Write a report.\n{{text}}' } } });
    assert.match(ok.result.content[0].text, /weekly-report/);
    const bad = await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'at_style', arguments: { name: 'research', instructions: 'x' } } });
    assert.ok(bad.result.isError);
    const list = (await (await fetch(url + '/api/styles')).json()).styles;
    assert.strictEqual(list.length, 1); assert.strictEqual(list[0].id, 'weekly-report');
    // autoOpen is a normal setting that defaults to on
    assert.strictEqual((await (await fetch(url + '/api/settings')).json()).autoOpen, true);
  } finally { p.kill(); }
});
