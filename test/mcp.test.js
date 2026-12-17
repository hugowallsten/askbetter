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
