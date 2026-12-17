'use strict';
const test = require('node:test');
const assert = require('node:assert');
const T = require('../tokens.js');
const E = require('../engine.js');

test('estimator: plausible ranges for English, Swedish, code, CJK, numbers', () => {
  const en = T.estimate('The quick brown fox jumps over the lazy dog.', 'gpt');
  assert.ok(en >= 8 && en <= 12, 'english ' + en);
  assert.ok(T.estimate('Skriv en landningssida för mitt kafé i Göteborg, tack!', 'gpt') > 10);
  assert.ok(T.estimate('function add(a, b) {\n  return a + b;\n}', 'gpt') >= 12);
  assert.strictEqual(T.estimate('', 'gpt'), 0);
  assert.ok(T.estimate('你好世界你好世界', 'qwen') < T.estimate('你好世界你好世界', 'claude'), 'qwen cheaper on CJK');
  assert.ok(T.estimate('1234567890', 'claude') > T.estimate('1234567890', 'gpt'), 'digits per family');
});

test('estimator: monotonic and range brackets the estimate', () => {
  const a = 'hello world ', long = a.repeat(50);
  assert.ok(T.estimate(long, 'claude') > T.estimate(a, 'claude') * 20);
  const r = T.estimateRange(long, 'claude');
  assert.ok(r.low <= r.mid && r.mid <= r.high);
});

test('estimator: every family works and unknown ids fall back to generic', () => {
  for (const id of T.IDS) assert.ok(T.estimate('Hello, world! 123', id) > 0, id);
  assert.strictEqual(T.estimate('hello there friend', 'nope'), T.estimate('hello there friend', 'generic'));
});

test('cost and context use', () => {
  assert.strictEqual(T.cost(1000, 1000, 0, 0), null);
  const c = T.cost(1000000, 500000, 3, 15);
  assert.strictEqual(c.input, 3); assert.strictEqual(c.output, 7.5); assert.strictEqual(c.total, 10.5);
  const u = T.contextUse(1000, 1000, 'claude'); assert.strictEqual(u.ctx, 200000); assert.strictEqual(u.pct, 1);
  assert.strictEqual(T.contextUse(10, 0, 'claude', 500).ctx, 500);
});

test('sections: XML and Markdown breakdown', () => {
  const x = T.sections('<role>You are X</role>\n<task>Do the thing</task>', 'gpt');
  assert.deepStrictEqual(x.map((p) => p.name), ['role', 'task']);
  const m = T.sections('# One\nfoo bar\n## Two\nbaz', 'gpt');
  assert.deepStrictEqual(m.map((p) => p.name), ['One', 'Two']);
});

test('guessFamily maps model names', () => {
  assert.strictEqual(T.guessFamily('claude-opus-5-5'), 'claude');
  assert.strictEqual(T.guessFamily('gpt-4o'), 'gpt');
  assert.strictEqual(T.guessFamily('llama3.1:8b'), 'llama');
  assert.strictEqual(T.guessFamily('gemini-2.5-pro'), 'gemini');
  assert.strictEqual(T.guessFamily('something-else'), 'generic');
});

test('budget trimming uses the chosen model family', () => {
  const txt = 'build a webshop for selling servers with stripe and a admin panel and user accounts';
  const a = E.rewrite(txt, { budget: 120, tokModel: 'gpt' }), b = E.rewrite(txt, { budget: 120, tokModel: 'mistral' });
  assert.ok(a.meta.tokens > 0 && b.meta.tokens > 0);
  assert.strictEqual(a.meta.tokens, E.estimateTokens(a.prompt, 'gpt'));
});

test('plan: period bounds, pace, daily share and per-prompt budgets', () => {
  const now = new Date(2026, 11, 17, 12);                       // 17 Dec 2026
  const b = T.periodBounds(1, now);
  assert.strictEqual(b.start.getDate(), 1); assert.strictEqual(b.end.getMonth(), 0);
  const b2 = T.periodBounds(20, now);                           // reset day later this month -> period started 20 Nov
  assert.strictEqual(b2.start.getMonth(), 10);
  const e = [{ t: new Date(2026, 11, 3).getTime(), pt: 1000, rt: 3000 }, { t: new Date(2026, 11, 17, 9).getTime(), pt: 500, rt: 1500 }];
  const p = T.plan({ unit: 'tokens', amount: 200000, resetDay: 1, promptsPerDay: 10, replyRatio: 3 }, e, now);
  assert.strictEqual(p.used, 6000); assert.strictEqual(p.todayUsed, 2000); assert.strictEqual(p.status, 'ok');
  assert.ok(p.perDay > 12000 && p.perDay < 14000);
  assert.ok(p.promptBudget >= 50 && p.replyBudget === Math.round(p.promptBudget * 3 / 50) * 50);
  assert.strictEqual(T.plan({ amount: 0 }, [], now), null);
  // too fast: huge usage early in the period
  const fast = T.plan({ unit: 'tokens', amount: 10000, resetDay: 1 }, [{ t: new Date(2026, 11, 2).getTime(), pt: 8000, rt: 0 }], now);
  assert.strictEqual(fast.status, 'fast');
  const over = T.plan({ unit: 'tokens', amount: 1000, resetDay: 1 }, e, now);
  assert.strictEqual(over.status, 'over'); assert.ok(over.remaining < 0);
  // money needs prices; with prices it converts
  assert.strictEqual(T.plan({ unit: 'money', amount: 20 }, [], now).needsPrices, true);
  const m = T.plan({ unit: 'money', amount: 20, resetDay: 10, promptsPerDay: 10, replyRatio: 3 }, [], now, { in: 3, out: 15 });
  assert.ok(m.promptBudget > 500 && !m.needsPrices);
  // tiny share -> flagged instead of a useless budget
  assert.strictEqual(T.plan({ unit: 'tokens', amount: 100, resetDay: 1 }, [], now).tooSmall, true);
});
