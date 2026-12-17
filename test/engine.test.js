'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine.js');

const flat = (o, pre = '') => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' && !Array.isArray(v) ? flat(v, pre + k + '.') : [pre + k]);

test('locales load and have required parts', () => {
  assert.ok(E.codes().includes('en'));
  for (const c of E.codes()) {
    const l = require(`../locales/${c}.json`);
    for (const part of ['meta', 'detect', 'prompt', 'ui', 'setup']) assert.ok(l[part], `${c} lacks ${part}`);
  }
});

test('every locale has exactly the same keys as English (translation parity)', () => {
  const en = require('../locales/en.json');
  for (const c of E.codes().filter((x) => x !== 'en')) {
    const l = require(`../locales/${c}.json`);
    for (const part of ['prompt', 'ui', 'setup']) {
      const a = new Set(flat(en[part])), b = new Set(flat(l[part]));
      assert.deepStrictEqual([...a].filter((k) => !b.has(k)), [], `${c}.${part} is missing keys`);
      assert.deepStrictEqual([...b].filter((k) => !a.has(k)), [], `${c}.${part} has extra keys`);
    }
  }
});

test('language and intent detection', () => {
  assert.strictEqual(E.detectLang('bygg en app som funkar på mobil'), 'sv');
  assert.strictEqual(E.detectLang('build me an app that works on mobile'), 'en');
  assert.strictEqual(E.rewrite('fix the login bug, it crashes', {}).meta.template, 'bugfix');
  assert.strictEqual(E.rewrite('bygg en todo app med react', {}).meta.template, 'phased');
  assert.strictEqual(E.rewrite('find and compare the best laptops', {}).meta.template, 'research');
});

test('phased template: phase count and pause rule', () => {
  const r = E.rewrite('build a todo app', { phases: 5, pause: true, lang: 'en' });
  assert.strictEqual((r.prompt.match(/^Phase \d/gm) || []).length, 6); // phase 0 + 5
  assert.match(r.prompt, /Stop after each phase/);
  assert.doesNotMatch(E.rewrite('build a todo app', { pause: false, lang: 'en' }).prompt, /Stop after each phase/);
});

test('forced prompt language differs from input language', () => {
  const r = E.rewrite('bygg en app', { lang: 'en' });
  assert.match(r.prompt, /senior engineer/i);
  assert.match(r.prompt, /Answer in English/);
});

test('token budget trims in order and reports step ids', () => {
  const big = E.rewrite('build a todo app with react', { phases: 6, aiContext: 'x'.repeat(900) });
  const small = E.rewrite('build a todo app with react', { phases: 6, aiContext: 'x'.repeat(900), budget: 300 });
  assert.ok(small.meta.tokens < big.meta.tokens);
  assert.strictEqual(small.meta.trimmed[0], 'keepOriginal');
  for (const id of small.meta.trimmed) assert.notStrictEqual(E.t('en', 'trimStep.' + id), 'trimStep.' + id);
});

test('AI context and answers end up in the prompt', () => {
  const r = E.rewrite('build x', { aiContext: 'Stack: Next.js', answers: [{ q: 'Mobile?', a: 'Yes' }], lang: 'en' });
  assert.match(r.prompt, /Stack: Next\.js/);
  assert.match(r.prompt, /Mobile\? → Yes/);
});

test('reply budget rule is added', () => {
  assert.match(E.rewrite('write an email', { replyBudget: 400, lang: 'en' }).prompt, /about 400 tokens/);
});

test('empty input gives empty prompt', () => {
  assert.strictEqual(E.rewrite('   ', {}).prompt, '');
});

test('trimming keeps an auto-detected language auto (no forced "answer in" rule)', () => {
  const r = E.rewrite('build a todo app with react', { budget: 120, phases: 6, lang: 'auto' });
  assert.doesNotMatch(r.prompt, /Answer in English/);
});

test('"add ..." and "lägg till ..." count as build requests', () => {
  assert.strictEqual(E.rewrite('add dark mode to my settings page', {}).meta.template, 'phased');
  assert.strictEqual(E.rewrite('lägg till mörkt läge i inställningarna', {}).meta.template, 'phased');
});

test('follow-up in a line: thread section first, no fresh phase 0, trims under budget, continue rule', () => {
  const th = { title: 'Shop', turns: 2, lastPrompt: 'build shop', lastReply: 'Created project. ' + 'detail '.repeat(200), next: 'payments' };
  const r = E.rewrite('add stripe payments', { lang: 'en', thread: th });
  assert.ok(r.prompt.startsWith('<thread>'));
  assert.strictEqual(r.meta.template, 'claude');
  assert.match(r.prompt, /do not redo finished work/i);
  const ph = E.rewrite('add stripe payments', { lang: 'en', template: 'phased', thread: th });
  assert.doesNotMatch(ph.prompt, /Phase 0/);
  const tight = E.rewrite('add stripe payments', { lang: 'en', thread: th, budget: 150 });
  assert.ok(tight.meta.trimmed.some((x) => x.startsWith('thread')) || !tight.meta.over);
  assert.ok(E.summarize('# H\nSentence one. Two.\n- a\n- b\n' + 'x '.repeat(600), 100).length <= 100);
  assert.strictEqual(E.rewrite('hello', { lang: 'en' }).prompt.includes('<thread>'), false);
});

test('styles: @messy <style> picks a style, plain words are never swallowed', () => {
  const E = require('../engine.js');
  assert.equal(E.parseStyle('@messy research best crm', []).id, 'research');
  const mid = E.parseStyle('fix the login bug @messy-bug it crashes on submit', []);
  assert.equal(mid.id, 'bugfix'); assert.equal(mid.text, 'fix the login bug it crashes on submit');
  assert.equal(E.parseStyle('best crm for a shop @messy-research', []).text, 'best crm for a shop');
  assert.equal(E.parseStyle('@messy-weekly shipped login', [{ id: 'weekly', name: 'Weekly' }]).custom.id, 'weekly');
  assert.equal(E.parseStyle('mail me@messy-bug.com now', []), null);
  assert.equal(E.parseStyle('x @messy-weekly-report y', [{ id: 'weekly-report', name: 'Weekly report' }]).custom.id, 'weekly-report');
  assert.equal(E.parseStyle('@ messy research best crm', []).text, 'best crm');
  assert.equal(E.parseStyle('@messy bug login crashes', []).id, 'bugfix');
  assert.equal(E.parseStyle('@messy room ideas', []).id, 'auto');
  assert.equal(E.parseStyle('build an app for todos', []), null);
  assert.equal(E.parseStyle('@ build an app', []), null);
  assert.equal(E.parseStyle('messy room ideas', []), null);
  assert.equal(E.parseStyle('messy: fix login bug', []).text, 'fix login bug');
  assert.equal(E.parseStyle('research: best crm', []), null);
  assert.ok(E.styleList([{ id: 'weekly', name: 'Weekly' }]).some((x) => x.name === 'weekly' && !x.builtin));
});
test('styles: custom style fills {{text}} and is protected from built-in names', () => {
  const E = require('../engine.js');
  const c = [{ id: 'weekly', name: 'Weekly report', body: 'Report:\n{{text}}\nMax 150 words.' }];
  const r = E.rewrite('@messy weekly shipped login', { styles: c });
  assert.equal(r.prompt, 'Report:\nshipped login\nMax 150 words.');
  assert.equal(r.meta.template, 'custom:weekly');
  assert.ok(E.validStyle({ name: 'Research', body: 'x' }).error);
  assert.equal(E.rewrite('@messy research best crm', {}).meta.template, 'research');
});

test('Ask Messy: FAQ matching finds the right answer without any AI, in both languages', () => {
  const E = require('../engine.js');
  for (const [lang, q, expect] of [['en', 'how do i install it', 'connect'], ['en', 'is it free', 'free'], ['sv', 'hur kopplar jag', 'kopplar'], ['en', 'window wont open', 'window']]) {
    const items = Object.values(require(`../locales/${lang}.json`).ui.faq.items);
    const m = E.faqMatch(q, items);
    assert.ok(m.best >= 0, q); assert.match(items[m.best].q.toLowerCase(), new RegExp(expect));
  }
  assert.equal(E.faqMatch('gibberish xyz', Object.values(require('../locales/en.json').ui.faq.items)).best, -1);
  assert.equal(Object.keys(require('../locales/en.json').ui.faq.items).length, 23);
});
