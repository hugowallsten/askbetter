/* ASKmessy rewrite engine — pure JS, no dependencies, runs in browser and Node.
 * All human-readable text lives in locales/*.json (add a language = add one file).
 * Takes sloppy text + settings and returns a structured, proven-template prompt.
 * Templates: phased build plan, Anthropic XML, CO-STAR, RISEN, RTF, bugfix, research, chain-of-thought, clean. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PMEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TK = (typeof module === 'object' && module.exports) ? require('./tokens.js') : globalThis.PMTokens;

  const DEFAULTS = {
    template: 'auto', lang: 'auto', detail: 'normal', role: '', tone: '',
    phases: 4, pause: true, askFirst: true, verify: true, sources: false,
    format: 'xml', target: 'claude', extra: '', keepOriginal: true, budget: 0, replyBudget: 0, autoSend: 0, tokModel: 'generic', ctxWindow: 0, priceIn: 0, priceOut: 0,
    planUnit: 'money', planAmount: 0, planResetDay: 1, planPromptsPerDay: 10, planReplyRatio: 3, planAdjust: 0, autoBudget: false, threadReport: true, autoOpen: true,
  };
  const TEMPLATE_IDS = ['auto', 'phased', 'claude', 'costar', 'risen', 'rtf', 'bugfix', 'research', 'cot', 'clean'];
  const FALLBACK_LANG = 'en';

  // Instructions for an LLM that rewrites prompts (model-facing, intentionally English).
  const TEMPLATE_GUIDE = {
    phased: 'Phased build plan: Phase 0 understand & plan (no code), then numbered build phases each with a deliverable and a "done when" check, pause for approval between phases, verify at the end.',
    claude: 'Anthropic style: XML tags (<role>, <task>, <context>, <requirements>, <constraints>, <output_format>) with clear direct instructions.',
    costar: 'CO-STAR: Context, Objective, Style, Tone, Audience, Response format.',
    risen: 'RISEN: Role, Instructions, Steps, End goal, Narrowing (constraints).',
    rtf: 'RTF: Role, Task, Format. Short.',
    bugfix: 'Debugging: symptom, reproduce, root cause, minimal fix, verify, explain. Do not touch unrelated code.',
    research: 'Research: multiple searches, primary sources, cross-check, cite every claim with link and date, flag uncertainty, summary first.',
    cot: 'Chain of thought: reason inside <thinking> tags first, then give the final result inside <answer> tags.',
    clean: 'Only fix spelling, grammar and clarity. Keep structure and meaning identical.',
  };

  const PHASE_SEQ = {
    1: ['core'], 2: ['core', 'test'], 3: ['skeleton', 'core', 'test'], 4: ['skeleton', 'core', 'edge', 'test'],
    5: ['skeleton', 'core', 'features', 'edge', 'test'], 6: ['skeleton', 'core', 'features', 'edge', 'ui', 'test'],
    7: ['skeleton', 'core', 'features', 'edge', 'ui', 'test', 'ship'],
  };
  const AUTO = { build: 'phased', fix: 'bugfix', research: 'research', write: 'costar', analyze: 'risen', plan: 'risen', general: 'claude' };
  const INTENT_ORDER = ['fix', 'research', 'analyze', 'write', 'build', 'plan'];
  const TECH = ['react', 'next.js', 'nextjs', 'vue', 'svelte', 'angular', 'node', 'node.js', 'typescript', 'javascript', 'python', 'rust', 'go', 'c#', 'java', 'php', 'sql', 'sqlite', 'postgres', 'mysql', 'mongodb', 'supabase', 'firebase', 'tailwind', 'docker', 'windows', 'linux', 'macos', 'unity', 'electron', 'mcp', 'api', 'rest', 'graphql', 'html', 'css', 'flask', 'django', 'fastapi', 'express', 'lovable', 'vercel', 'stripe', 'openai', 'anthropic', 'claude', 'ollama', 'powershell', 'bash', 'git', 'github'];

  /* ---------- locales ---------- */
  let LOCALES = {};
  let compiled = null;
  function setLocales(obj) { LOCALES = obj || {}; compiled = null; }
  function codes() { return Object.keys(LOCALES); }
  function localeInfo() { return codes().map((c) => ({ code: c, name: LOCALES[c].meta.name, englishName: LOCALES[c].meta.englishName || LOCALES[c].meta.name })); }
  const loc = (code) => LOCALES[code] || LOCALES[FALLBACK_LANG] || LOCALES[codes()[0]];
  const fmt = (str, vars) => String(str || '').replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
  // UI strings: t('stat.line', vars) with dotted path, falls back to English then to the key.
  function t(code, key, vars) {
    const walk = (o) => key.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
    let v = walk((loc(code) || {}).ui);
    if (v == null) v = walk((LOCALES[FALLBACK_LANG] || {}).ui);
    return v == null ? key : fmt(v, vars);
  }
  function tSetup(code, key, vars) {
    const l = loc(code); const v = l && l.setup && l.setup[key];
    return v == null ? key : fmt(v, vars);
  }
  function compile() {
    if (compiled) return compiled;
    const c = { stop: {}, chars: {}, intents: {}, filler: [], constraint: [] };
    for (const code of codes()) {
      const d = LOCALES[code].detect || {};
      c.stop[code] = new Set((d.stopwords || []).map((w) => w.toLowerCase()));
      c.chars[code] = d.chars ? new RegExp(d.chars, 'i') : null;
      for (const k of INTENT_ORDER) if (d.intents && d.intents[k]) (c.intents[k] = c.intents[k] || []).push(new RegExp(d.intents[k], 'i'));
      if (d.filler) c.filler.push(d.filler);
      if (d.constraint) c.constraint.push(d.constraint);
    }
    c.fillerRx = c.filler.length ? new RegExp(c.filler.join('|'), 'gi') : null;
    c.constraintRx = c.constraint.length ? new RegExp(c.constraint.join('|'), 'i') : null;
    compiled = c; return c;
  }

  // Node: load ./locales/*.json automatically.
  if (typeof process !== 'undefined' && process.versions && process.versions.node && typeof require === 'function') {
    try {
      const fs = require('fs'), path = require('path');
      const dir = path.join(__dirname, 'locales'); const all = {};
      for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); all[o.meta.code] = o; }
      setLocales(all);
    } catch (e) { /* browser or missing folder: call setLocales() */ }
  }

  /* ---------- text processing ---------- */
  function clean(text) {
    return String(text || '').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[ \u00a0]+/g, ' ')
      .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function detectLang(text) {
    const c = compile(); const words = text.toLowerCase().match(/[\p{L}']+/gu) || [];
    let best = FALLBACK_LANG, bestScore = 0;
    for (const code of codes()) {
      let score = 0;
      for (const w of words) if (c.stop[code].has(w)) score++;
      if (c.chars[code] && c.chars[code].test(text)) score += 2;
      if (score > bestScore) { best = code; bestScore = score; }
    }
    return best;
  }
  function detectIntent(text) {
    const c = compile(); const first = text.slice(0, 400);
    let best = null, bestPos = Infinity;
    for (const k of INTENT_ORDER) for (const rx of c.intents[k] || []) {
      const m = rx.exec(first);
      if (m && m.index < bestPos) { best = k; bestPos = m.index; }
    }
    return best || 'general';
  }
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  function tidyUnit(s) {
    const c = compile();
    if (c.fillerRx) s = s.replace(c.fillerRx, '');
    s = cap(s.replace(/\s+/g, ' ').trim().replace(/^[-*•]\s*|^\d+[.)]\s*/, ''));
    if (s && !/[.!?:;)\]"']$/.test(s)) s += '.';
    return s;
  }
  function parse(text) {
    const c = compile(); const units = [];
    for (const line of text.split('\n')) {
      const l = line.trim(); if (!l) continue;
      if (/^([-*•]|\d+[.)])\s+/.test(l)) { units.push({ t: tidyUnit(l), bullet: true }); continue; }
      for (const p of l.split(/(?<=[.!?])\s+/)) if (p.trim()) units.push({ t: tidyUnit(p), bullet: false });
    }
    if (!units.length) return { goal: '', details: [], constraints: [], tech: [] };
    let goalIdx = units.findIndex((u) => !u.bullet); if (goalIdx < 0) goalIdx = 0;
    const details = [], constraints = [];
    units.forEach((u, i) => { if (i !== goalIdx) (c.constraintRx && c.constraintRx.test(u.t) ? constraints : details).push(u.t); });
    const low = text.toLowerCase();
    const tech = TECH.filter((x) => new RegExp('(^|[^a-z0-9])' + x.replace(/[.+#]/g, '\\$&') + '($|[^a-z0-9])', 'i').test(low));
    return { goal: units[goalIdx].t, details, constraints, tech: [...new Set(tech)] };
  }
  const bullets = (arr) => arr.map((x) => '- ' + x).join('\n');
  const numbered = (arr) => arr.map((x, i) => `${i + 1}. ${x}`).join('\n');

  function phasesBlock(P, s) {
    const seq = PHASE_SEQ[Math.max(1, Math.min(7, +s.phases || 4))];
    const ph = P.phase;
    const lines = (s.thread && s.thread.turns > 0) ? [] : [`${ph.label} 0 — ${P.planDoc}\n${ph.deliver}: ${P.planDesc}\n${ph.done}: ${P.planDone}`];
    seq.forEach((k, i) => {
      const [name, deliver, done] = P.phaseLib[k];
      lines.push(`${ph.label} ${i + 1} — ${name}\n${ph.deliver}: ${deliver}\n${ph.done}: ${done}`);
    });
    return lines.join('\n\n');
  }

  /* ---------- build ---------- */
  function build(raw, s) {
    const text = clean(raw);
    const lang = s.lang === 'auto' ? detectLang(text) : s.lang;
    const P = loc(lang).prompt;
    const intent = detectIntent(text);
    const followUp = !!(s.thread && s.thread.turns > 0);
    const tpl = s.template === 'auto' ? (followUp && AUTO[intent] === 'phased' ? 'claude' : AUTO[intent]) : s.template; // a follow-up is not a new project: no fresh phase plan
    const meta = { lang, intent, template: tpl };
    if (!text) return { prompt: '', meta };
    if (tpl === 'clean') {
      const joined = text.split('\n').map((l) => {
        const tr = l.trim(); if (!tr) return '';
        return (/^([-*•]|\d+[.)])\s+/.test(tr) ? '- ' : '') + tidyUnit(tr);
      }).join('\n');
      meta.chars = joined.length;
      return { prompt: joined, meta, parsed: parse(text) };
    }
    const p = parse(text);
    const short = s.detail === 'short', full = s.detail === 'full';
    const role = s.role.trim() || P.roles[intent] || P.roles.general;
    const tone = s.tone.trim() || P.defaultTone;
    const S = [];
    const add = (tag, body) => { if (body && String(body).trim()) S.push({ tag, title: P.sections[tag] || tag, body: String(body).trim() }); };
    const ctx = p.details.length ? bullets(p.details) : '';
    const tech = p.tech.length ? p.tech.join(', ') : '';
    const sentence = (x) => (x ? cap(x) + '.' : '');

    switch (tpl) {
      case 'phased':
        if (!short) add('role', sentence(role));
        add('goal', p.goal); add('details', ctx); add('tech', tech);
        add('constraints', bullets(p.constraints.concat(short ? [] : [P.rules.noScope])));
        add('phases', phasesBlock(P, s));
        break;
      case 'bugfix':
        if (!short) add('role', sentence(role));
        add('symptom', p.goal); add('context', ctx); add('tech', tech);
        add('constraints', bullets(p.constraints.concat([P.rules.bugfixNoTouch])));
        add('steps', numbered(P.fixSteps));
        break;
      case 'research':
        if (!short) add('role', sentence(role));
        add('question', p.goal); add('context', ctx); add('constraints', bullets(p.constraints));
        add('method', numbered(P.researchSteps)); add('output', P.researchOut);
        break;
      case 'costar':
        add('context', ctx); add('objective', p.goal); add('style', sentence(role)); add('tone', tone);
        add('audience', P.defaultAudience);
        add('response', (p.constraints.length ? bullets(p.constraints) + '\n' : '') + P.defaultResponse);
        break;
      case 'risen':
        add('role', sentence(role)); add('instructions', [p.goal, ctx].filter(Boolean).join('\n'));
        add('steps', numbered(P.risenSteps)); add('endgoal', p.goal); add('narrowing', bullets(p.constraints));
        break;
      case 'rtf':
        add('role', sentence(role)); add('task', [p.goal, ctx].filter(Boolean).join('\n'));
        add('format', (p.constraints.length ? bullets(p.constraints) + '\n' : '') + P.defaultResponse);
        break;
      case 'cot':
        add('task', [p.goal, ctx].filter(Boolean).join('\n')); add('constraints', bullets(p.constraints)); add('rules', P.cotRule);
        break;
      case 'claude':
      default:
        if (!short) add('role', sentence(role));
        add('task', p.goal); add('context', ctx); add('tech', tech); add('constraints', bullets(p.constraints));
        add('output', P.defaultResponse);
        break;
    }

    const th = s.thread;
    if (th && th.turns > 0) { // a follow-up in an existing line: tell the model where we are
      const cut = (x, n) => { x = String(x || '').trim(); return x.length > n ? x.slice(0, n - 1).trim() + '…' : x; };
      const T = P.thread, lim = +th.limit || 700;
      const parts = [fmt(T.intro, { title: th.title || '', n: th.turns })];
      if (th.lastPrompt) parts.push(T.lastPrompt + ' ' + cut(th.lastPrompt, Math.round(lim / 2)));
      if (th.lastReply) parts.push(T.lastReply + '\n' + cut(th.lastReply, lim));
      if (th.next) parts.push(T.next + ' ' + cut(th.next, 200));
      S.unshift({ tag: 'thread', title: P.sections.thread, body: parts.join('\n') });
    }
    const ai = (s.aiContext || '').trim();
    if (ai) add('aicontext', ai);
    const ans = (s.answers || []).filter((x) => x && x.a && String(x.a).trim());
    if (ans.length) add('answers', ans.map((x) => `- ${x.q} → ${String(x.a).trim()}`).join('\n'));

    const R = P.rules, rules = [];
    const codeish = ['phased', 'bugfix', 'claude'].includes(tpl);
    if (tpl === 'phased') rules.push(s.pause ? R.pause : R.noPause);
    if (s.askFirst && !short && tpl !== 'cot') rules.push(R.askFirst);
    if (!short) rules.push(R.assume);
    if (th && th.turns > 0) rules.push(R.continue);
    if (s.verify && codeish) rules.push(R.verify);
    if (s.sources || tpl === 'research') rules.push(R.sources);
    if (s.target === 'agent' && codeish) rules.push(R.agent);
    if (full) rules.push(R.detailExtra);
    if (+s.replyBudget > 0) rules.push(fmt(tpl === 'phased' ? R.replyBudgetPhase : R.replyBudget, { n: Math.round(+s.replyBudget) }));
    if (s.lang !== 'auto') rules.push(R.answerLang);
    add('rules', bullets(rules));
    if (s.extra && s.extra.trim()) add('extra', s.extra.trim());
    if (s.keepOriginal && !short) add('original', text);

    const xml = s.format === 'xml';
    const prompt = S.map((x) => (xml ? `<${x.tag}>\n${x.body}\n</${x.tag}>` : `## ${x.title}\n${x.body}`)).join('\n\n');
    meta.chars = prompt.length; meta.sections = S.map((x) => x.tag);
    return { prompt, meta, parsed: p };
  }

  /** Short extractive summary of a long AI answer: headings, bullets and first sentences, up to `max` chars. Deterministic, no AI. */
  function summarize(text, max) {
    max = max || 700;
    const t = String(text || '').replace(/```[\s\S]*?```/g, ' [code] ').replace(/\r/g, '').trim();
    if (t.length <= max) return t;
    const lines = t.split('\n').map((l) => l.trim()).filter(Boolean);
    const key = lines.filter((l) => /^(#{1,4}\s|[-*•]\s|\d+[.)]\s)/.test(l));
    const first = lines.filter((l) => !/^(#{1,4}\s|[-*•]\s|\d+[.)]\s)/.test(l)).slice(0, 2);
    let out = first.join(' ');
    for (const l of key) { if ((out + '\n' + l).length > max) break; out += '\n' + l; }
    return out.length > max ? out.slice(0, max - 1).trim() + '…' : out;
  }

  const estimateTokens = (s, model) => TK.estimate(s, model || 'generic');

  // Token budget: drop the least valuable parts step by step. Returns step ids (UI translates them).
  const TRIM_STEPS = [
    { id: 'threadShort', apply: (s) => { s.thread = Object.assign({}, s.thread, { limit: 300 }); }, when: (s) => s.thread && s.thread.turns > 0 && (+s.thread.limit || 700) > 300 },
    { id: 'keepOriginal', apply: (s) => { s.keepOriginal = false; } },
    { id: 'verifyAsk', apply: (s) => { s.verify = false; s.askFirst = false; } },
    { id: 'phases3', apply: (s) => { if (s.phases > 3) s.phases = 3; }, when: (s, tpl) => tpl === 'phased' },
    { id: 'detailShort', apply: (s) => { s.detail = 'short'; } },
    { id: 'ctxShort', apply: (s) => { s.aiContext = (s.aiContext || '').slice(0, Math.max(200, Math.floor((s.aiContext || '').length / 2))); }, when: (s) => (s.aiContext || '').length > 300 },
    { id: 'phases2', apply: (s) => { if (s.phases > 2) s.phases = 2; }, when: (s, tpl) => tpl === 'phased' },
    { id: 'rtf', apply: (s) => { s.template = 'rtf'; }, when: (s) => s.template !== 'rtf' && s.template !== 'clean' },
    { id: 'threadMin', apply: (s) => { s.thread = Object.assign({}, s.thread, { limit: 120 }); }, when: (s) => s.thread && s.thread.turns > 0 && (+s.thread.limit || 700) > 120 },
    { id: 'ctxHard', apply: (s) => { s.aiContext = (s.aiContext || '').slice(0, 250); }, when: (s) => (s.aiContext || '').length > 250 },
  ];

  // ---------- styles: `@messy research ...`, `@messy bug ...`, plus your own ----------
  const STYLE_ALIASES = {
    auto: 'auto', messy: 'auto', build: 'phased', phased: 'phased', plan: 'phased', steps: 'phased',
    claude: 'claude', structured: 'claude', write: 'costar', costar: 'costar', email: 'costar', risen: 'risen',
    quick: 'rtf', rtf: 'rtf', bug: 'bugfix', bugfix: 'bugfix', debug: 'bugfix', research: 'research', sources: 'research',
    think: 'cot', cot: 'cot', reason: 'cot', clean: 'clean', tidy: 'clean',
  };
  const slug = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  function findStyle(word, custom) {
    const w = slug(word); if (!w) return null;
    for (const c of custom || []) {
      if (slug(c.id) === w || slug(c.name) === w || (c.aliases || []).some((a) => slug(a) === w)) return { custom: c };
    }
    if (STYLE_ALIASES[w]) return { id: STYLE_ALIASES[w] };
    return null;
  }
  // The trigger is `@messy-<style>` (no spaces) ANYWHERE in the message: "fix the login bug @messy-bug it crashes on submit".
  // `@messy` alone also works. The marker is removed from the text. At the very start, `@messy <style> text` still works too.
  // Without any @, only `messy: text` or `messy <style> text` count, so "messy room ideas" is never swallowed.
  function parseStyle(raw, custom) {
    const full = String(raw || '').trim();
    let style = null, found = false;
    const re = /(^|[\s(])@\s?messy(?:-([A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*))?-?(?=$|[\s.,;:!?)])/gi;
    let text = full.replace(re, (all, pre, word) => {
      found = true;
      if (word && !style) style = findStyle(word, custom);
      return pre;
    });
    if (found) {
      text = text.replace(/[ \t]{2,}/g, ' ').replace(/^[\s:,-]+/, '').trim();
      if (!style) {
        // legacy `@messy research text` at the start (the marker above was bare)
        const w = text.match(/^([A-Za-z0-9_-]+)\b[ \t:,-]*([\s\S]*)$/);
        if (w && /^@\s?messy(?![-\w])/i.test(full)) { const st = findStyle(w[1], custom); if (st) { style = st; text = w[2]; } }
      }
      return Object.assign(style || { id: 'auto' }, { text });
    }
    const t = full.replace(/^@\s*/, '');
    const m = t.match(/^messy\b[ \t]*:?[ \t]*([\s\S]*)$/i);
    if (!m) return null;
    const colon = /^messy\b[ \t]*:/i.test(t), w = m[1].match(/^([A-Za-z0-9_-]+)\b[ \t:,-]*([\s\S]*)$/);
    if (w) { const st = findStyle(w[1], custom); if (st) return Object.assign(st, { text: w[2] }); }
    return colon ? { id: 'auto', text: m[1] } : null;
  }
  // What the user (and the AI) can pick after @messy. Custom styles are appended by the caller's list.
  const BUILTIN_STYLES = [
    { name: 'auto', id: 'auto', desc: 'Messy picks the best fit (default).' },
    { name: 'build', id: 'phased', desc: 'Build something in phases with a clear plan.' },
    { name: 'claude', id: 'claude', desc: 'Structured XML-tag prompt, great for Claude.' },
    { name: 'write', id: 'costar', desc: 'Writing, emails, posts: audience, tone, format.' },
    { name: 'risen', id: 'risen', desc: 'Role, steps and end goal for analysis and plans.' },
    { name: 'quick', id: 'rtf', desc: 'Short and light: role, task, format.' },
    { name: 'bug', id: 'bugfix', desc: 'Fix a bug: symptoms, cause, minimal fix, test.' },
    { name: 'research', id: 'research', desc: 'Research with sources, cross-checking and dates.' },
    { name: 'think', id: 'cot', desc: 'Reason step by step before answering.' },
    { name: 'clean', id: 'clean', desc: 'Only tidy the wording, add nothing.' },
  ];
  function styleList(custom) {
    return BUILTIN_STYLES.map((b) => ({ name: b.name, desc: b.desc, builtin: true }))
      .concat((custom || []).map((c) => ({ name: c.id, desc: c.desc || c.name, builtin: false })));
  }
  function renderCustom(c, raw, s) {
    const text = clean(raw);
    const lang = s.lang === 'auto' ? detectLang(text) : s.lang;
    const ans = (s.answers || []).filter((x) => x && x.a && String(x.a).trim()).map((x) => `- ${x.q} → ${String(x.a).trim()}`).join('\n');
    const body = String(c.body || '');
    let out = body.replace(/\{\{\s*text\s*\}\}/gi, () => text).replace(/\{\{\s*extra\s*\}\}/gi, () => (s.extra || '').trim()).replace(/\{\{\s*answers\s*\}\}/gi, () => ans);
    if (!/\{\{\s*text\s*\}\}/i.test(body) && text) out += '\n\n' + text;
    if (!/\{\{\s*extra\s*\}\}/i.test(body) && s.extra && s.extra.trim()) out += '\n\n' + s.extra.trim();
    if (!/\{\{\s*answers\s*\}\}/i.test(body) && ans) out += '\n\n' + ans;
    out = out.trim();
    return { prompt: text ? out : '', meta: { lang, intent: detectIntent(text), template: 'custom:' + c.id, style: c.name, chars: out.length, sections: [] }, parsed: parse(text) };
  }
  function validStyle(x) {
    const name = String((x && x.name) || '').trim().slice(0, 40), id = slug((x && x.id) || name);
    const body = String((x && (x.body || x.instructions)) || '').trim().slice(0, 8000);
    if (!name || !id || !body) return null;
    if (STYLE_ALIASES[id] || TEMPLATE_IDS.includes(id) || id === 'messy') return { error: 'reserved', id };
    const aliases = (Array.isArray(x.aliases) ? x.aliases : []).map(slug).filter((a) => a && a !== id && !STYLE_ALIASES[a]).slice(0, 5);
    return { id, name, desc: String(x.description || x.desc || '').trim().slice(0, 200), body, aliases };
  }

  // ---------- Ask Messy: built-in FAQ matching (no AI) ----------
  const STOP = new Set('the a an and or of to in on for is are am be do does did how what why where when who can could should would i you it my me we our your this that with from at as not no yes if so but about there their its it\'s och att det som en ett jag du ni vi har kan ska hur vad varf\u00f6r var n\u00e4r vem \u00e4r inte med av f\u00f6r p\u00e5 till om den de min mitt mina din ditt dina'.split(' '));
  const toks = (s) => (String(s || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 1 && !STOP.has(w));
  function faqMatch(question, items) {
    const qt = toks(question);
    const scored = (items || []).map((it, idx) => {
      const kw = new Set(toks(it.k)), qq = new Set(toks(it.q));
      let sc = 0;
      for (const w of qt) {
        if (kw.has(w)) sc += 3;
        else if (w.length >= 5 && [...kw].some((x) => x.length >= 5 && x.slice(0, 5) === w.slice(0, 5))) sc += 3;
        else if (w.length >= 4 && [...kw].some((x) => x.length >= 4 && (x.startsWith(w) || w.startsWith(x)))) sc += 2;
        if (qq.has(w) || (w.length >= 4 && [...qq].some((x) => x.length >= 4 && (x.startsWith(w) || w.startsWith(x))))) sc += 1.5;
      }
      return { idx, score: sc };
    }).sort((a, b) => b.score - a.score);
    const best = scored[0] && scored[0].score >= 3 ? scored[0].idx : -1;
    return { best, related: scored.filter((x) => x.score > 0 && x.idx !== best).slice(0, 3).map((x) => x.idx) };
  }

  function rewrite(raw, settings) {
    const s = Object.assign({}, DEFAULTS, settings || {});
    const customList = Array.isArray(s.styles) ? s.styles : [];
    const ps = parseStyle(raw, customList);
    let via = '';
    if (!ps) raw = String(raw || '').replace(/^\s*@\s*/, '');
    if (ps) { raw = ps.text; via = ps.custom ? ps.custom.name : ps.id; if (ps.custom) s.template = 'custom:' + ps.custom.id; else s.template = ps.id; }
    if (String(s.template).startsWith('custom:')) {
      const c = customList.find((x) => 'custom:' + x.id === s.template);
      if (c) { const r = renderCustom(c, raw, s); r.meta.tokens = estimateTokens(r.prompt, s.tokModel); r.meta.budget = Math.round(+s.budget || 0); r.meta.trimmed = []; r.meta.over = r.meta.budget > 0 && r.meta.tokens > r.meta.budget; if (via) r.meta.via = via; return r; }
      s.template = 'auto';
    }
    let r = build(raw, s);
    if (via) r.meta.via = via;
    const budget = Math.round(+s.budget || 0);
    r.meta.budget = budget; r.meta.trimmed = []; r.meta.tokens = estimateTokens(r.prompt, s.tokModel); r.meta.over = false;
    if (budget > 0 && r.meta.tokens > budget && r.meta.template !== 'clean') {
      const w = Object.assign({}, s, { template: r.meta.template });
      const steps = [];
      for (const st of TRIM_STEPS) {
        if (st.when && !st.when(w, r.meta.template)) continue;
        const before = r.prompt; st.apply(w);
        const next = build(raw, w);
        if (next.prompt === before) continue;
        r = next; steps.push(st.id); r.meta.tokens = estimateTokens(r.prompt, s.tokModel);
        if (r.meta.tokens <= budget) break;
      }
      r.meta.budget = budget; r.meta.trimmed = steps; r.meta.over = r.meta.tokens > budget;
    }
    return r;
  }

  return { tokens: TK, DEFAULTS, TEMPLATE_IDS, TEMPLATE_GUIDE, setLocales, localeInfo, codes, t, tSetup, fmt, rewrite, faqMatch, parseStyle, styleList, BUILTIN_STYLES, validStyle, slug, STYLE_ALIASES, detectLang, detectIntent, clean, estimateTokens, summarize };
});
