/* Promptmeister token estimator: pure JS, no dependencies, browser + Node.
 *
 * Real tokenizers need big vocabulary files, so this is a calibrated ESTIMATE, not an exact count.
 * It splits text into words, numbers, symbols, whitespace, CJK, other scripts and emoji, and prices each
 * kind per model family. Typical error is about +-10-15 % on normal text, more on unusual text.
 * Exact counts: use "Count exactly" in the app (needs an API key for a provider that offers counting).
 *
 * Context windows are typical values for the family and you can override them in settings.
 * Prices are NOT built in (they change often): enter your own $ per 1M tokens and costs are computed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PMTokens = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // wl: letters per token for ordinary words. digit: digits per token. sym: symbols per token in a run.
  // cjk: tokens per CJK character. other: letters per token for other scripts (Cyrillic, Arabic ...).
  // mult: overall calibration factor for the family. acc: penalty for accented Latin letters (a-umlaut, a-ring ...). nl: tokens per newline run.
  // ctx: typical context window (tokens). err: +- spread shown as a range.
  const PROFILES = {
    generic:  { name: 'Generic (any model)',        wl: 4.0, digit: 2.5, sym: 1.6, cjk: 1.3, other: 2.2, acc: 0.75, nl: 1, mult: 1.0, ctx: 32000,   err: 0.18 },
    claude:   { name: 'Claude',                     wl: 4.0, digit: 1.6, sym: 1.5, cjk: 1.4, other: 2.0, acc: 0.75, nl: 1, mult: 1.1, ctx: 200000,  err: 0.12 },
    gpt:      { name: 'GPT / o-series (o200k)',     wl: 4.3, digit: 3.0, sym: 1.7, cjk: 1.0, other: 2.6, acc: 0.8,  nl: 1, mult: 1.0, ctx: 128000,  err: 0.10 },
    gpt4:     { name: 'GPT-4 / 3.5 (cl100k)',       wl: 4.0, digit: 3.0, sym: 1.6, cjk: 1.6, other: 2.0, acc: 0.7,  nl: 1, mult: 1.03, ctx: 128000,  err: 0.10 },
    gemini:   { name: 'Gemini',                     wl: 4.0, digit: 1.5, sym: 1.6, cjk: 1.0, other: 2.8, acc: 0.85, nl: 1, mult: 0.97, ctx: 1000000, err: 0.15 },
    llama:    { name: 'Llama 3 / 4',                wl: 4.1, digit: 3.0, sym: 1.7, cjk: 1.2, other: 2.2, acc: 0.75, nl: 1, mult: 1.0, ctx: 128000,  err: 0.12 },
    mistral:  { name: 'Mistral / Mixtral',          wl: 3.6, digit: 1.4, sym: 1.5, cjk: 1.6, other: 1.8, acc: 0.7,  nl: 1, mult: 1.08, ctx: 128000,  err: 0.15 },
    qwen:     { name: 'Qwen',                       wl: 4.0, digit: 1.4, sym: 1.6, cjk: 0.8, other: 2.4, acc: 0.8,  nl: 1, mult: 1.0, ctx: 128000,  err: 0.15 },
    deepseek: { name: 'DeepSeek',                   wl: 4.0, digit: 1.5, sym: 1.6, cjk: 0.8, other: 2.3, acc: 0.8,  nl: 1, mult: 1.0, ctx: 128000,  err: 0.15 },
    grok:     { name: 'Grok',                       wl: 4.0, digit: 2.5, sym: 1.6, cjk: 1.3, other: 2.2, acc: 0.75, nl: 1, mult: 1.0, ctx: 128000,  err: 0.18 },
    local:    { name: 'Local model (small)',        wl: 3.6, digit: 1.5, sym: 1.4, cjk: 1.6, other: 1.8, acc: 0.7,  nl: 1, mult: 1.1, ctx: 8000,    err: 0.20 },
  };
  const IDS = Object.keys(PROFILES);

  // One alternation, longest-first: words, accented words, digit runs, CJK, other letters, emoji, newlines, symbols, spaces.
  const L = 'A-Za-z\\u00C0-\\u024F', CJK = '\\u3040-\\u30FF\\u3400-\\u9FFF\\uAC00-\\uD7AF', OTH = '\\u0370-\\u03FF\\u0400-\\u052F\\u0590-\\u06FF\\u0900-\\u0DFF\\u0E00-\\u0E7F', EMO = '\\u{1F000}-\\u{1FFFF}\\u2600-\\u27BF';
  const SYM = '\\u0021-\\u002F\\u003A-\\u0040\\u005B-\\u0060\\u007B-\\u007E\\u00A0-\\u00BF\\u2000-\\u25FF';
  const RX = new RegExp(`[${L}]+(?:'[a-z]+)?|\\d+|[${CJK}]|[${OTH}]+|[${EMO}]\\uFE0F?|\\n+|[${SYM}]+|[ \\t]+|\\S`, 'gu');
  const ACCENT = /[\u00C0-\u024F]/;

  function profile(id) { return PROFILES[id] || PROFILES.generic; }

  // Tokens for one word: short common words are one token, long words split roughly every `wl` letters.
  function wordTokens(w, p) {
    const accented = ACCENT.test(w);
    const per = accented ? p.wl * p.acc : p.wl;
    const len = w.length;
    if (len <= per + 1.5) return 1;
    return Math.ceil(len / per);
  }

  /** Estimate tokens. Returns a number (mid estimate). Use estimateRange for low/high. */
  function estimate(text, model) {
    if (!text) return 0;
    const p = profile(model);
    let t = 0, m;
    RX.lastIndex = 0;
    while ((m = RX.exec(text))) {
      const s = m[0], c = s.charCodeAt(0);
      if (/^[ \t]+$/.test(s)) { if (s.length >= 4) t += 1; continue; }          // single spaces ride on the next word; indents cost 1
      if (c === 10) { t += p.nl; continue; }
      if (c >= 48 && c <= 57) { t += Math.ceil(s.length / p.digit); continue; }
      if (/^[\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]$/.test(s)) { t += p.cjk; continue; }
      if (/^[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/u.test(s)) { t += 2.5; continue; }
      if (/^[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0E7F]+$/.test(s)) { t += Math.ceil(s.length / p.other); continue; }
      if (/^[A-Za-z\u00C0-\u024F]/.test(s)) { t += wordTokens(s.replace(/'.*/, ''), p) + (s.includes("'") ? 1 : 0); continue; }
      if (s.length === 1 && !/[\u0021-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]/.test(s)) { t += 1; continue; }
      t += Math.ceil(s.length / p.sym);                                         // symbol run, e.g. "</", "();", "```"
    }
    return Math.max(1, Math.round(t * (p.mult || 1)));
  }

  function estimateRange(text, model) {
    const mid = estimate(text, model), e = profile(model).err;
    return { mid, low: Math.max(0, Math.round(mid * (1 - e))), high: Math.round(mid * (1 + e)) };
  }

  /** Cost in the user's currency from $ per 1M tokens. Returns null when no price is set. */
  function cost(tokensIn, tokensOut, priceIn, priceOut) {
    const pi = +priceIn || 0, po = +priceOut || 0;
    if (!pi && !po) return null;
    return { input: tokensIn * pi / 1e6, output: tokensOut * po / 1e6, total: (tokensIn * pi + tokensOut * po) / 1e6 };
  }

  /** Share of the context window a prompt (plus the reply budget) uses. */
  function contextUse(promptTokens, replyTokens, model, ctxOverride) {
    const ctx = +ctxOverride > 0 ? +ctxOverride : profile(model).ctx;
    const used = promptTokens + (+replyTokens || 0);
    return { ctx, used, pct: ctx ? used / ctx * 100 : 0 };
  }

  /** Token cost per section, so you can see what to cut. XML tags or Markdown headings are the sections. */
  function sections(text, model) {
    if (!text || !text.trim()) return [];
    const out = [];
    const xml = /<([A-Za-z_][\w-]*)>([\s\S]*?)<\/\1>/g;
    let m, found = false, last = 0;
    while ((m = xml.exec(text))) {
      found = true;
      const before = text.slice(last, m.index).trim();
      if (before) out.push({ name: '…', tokens: estimate(before, model) });
      out.push({ name: m[1], tokens: estimate(m[0], model) });
      last = m.index + m[0].length;
    }
    if (found) { const tail = text.slice(last).trim(); if (tail) out.push({ name: '…', tokens: estimate(tail, model) }); return out; }
    const parts = text.split(/^(?=#{1,4} )/m);
    for (const part of parts) {
      if (!part.trim()) continue;
      const h = /^#{1,4} +(.+)/.exec(part);
      out.push({ name: h ? h[1].trim().slice(0, 40) : '…', tokens: estimate(part, model) });
    }
    return out;
  }


  /* ---------- Monthly plan: usage tracking, pace and per-prompt budgets ---------- */
  const DAY = 86400000;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  /** Billing period that contains `now`, resetting on `resetDay` (1-28) at local midnight. */
  function periodBounds(resetDay, now) {
    const rd = Math.max(1, Math.min(28, Math.round(+resetDay) || 1)), n = now || new Date();
    let start = new Date(n.getFullYear(), n.getMonth(), rd);
    if (start > n) start = new Date(n.getFullYear(), n.getMonth() - 1, rd);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, rd);
    return { start, end };
  }

  /** What one logged prompt costs, in the plan's unit. entry: { pt, rt, c } (tokens in, tokens out, money or null). */
  function entryValue(e, unit, prices) {
    if (unit === 'tokens') return (+e.pt || 0) + (+e.rt || 0);
    if (typeof e.c === 'number') return e.c;
    const c = cost(+e.pt || 0, +e.rt || 0, prices && prices.in, prices && prices.out);
    return c ? c.total : 0;
  }

  /**
   * Budget plan. cfg: { unit:'money'|'tokens', amount, resetDay, promptsPerDay, replyRatio, adjust }
   * entries: usage log. prices: { in, out } per 1M tokens (needed for the money unit). Returns null when no plan.
   * Per-prompt suggestions: a prompt of p tokens is assumed to get a reply of replyRatio*p tokens.
   */
  function plan(cfg, entries, now, prices, ctxMax) {
    if (!cfg || !(+cfg.amount > 0)) return null;
    const n = now || new Date(), unit = cfg.unit === 'tokens' ? 'tokens' : 'money';
    const { start, end } = periodBounds(cfg.resetDay, n);
    const daysTotal = Math.round((end - start) / DAY), today0 = startOfDay(n);
    const daysLeft = Math.max(1, Math.round((end - today0) / DAY));          // including today
    const elapsedDays = Math.max(1, (n - start) / DAY);
    const inPeriod = (entries || []).filter((e) => e.t >= start.getTime() && e.t < end.getTime());
    const sum = (list) => list.reduce((a, e) => a + entryValue(e, unit, prices), 0);
    const adjust = +cfg.adjust || 0;
    const used = sum(inPeriod) + adjust;
    const todayUsed = sum(inPeriod.filter((e) => e.t >= today0.getTime()));
    const amount = +cfg.amount, remaining = amount - used;
    const perDay = Math.max(0, (amount - (used - todayUsed)) / daysLeft);     // fair share of what was left at the start of today
    const projected = used / elapsedDays * daysTotal;
    const pctUsed = used / amount * 100, pctTime = (n - start) / (end - start) * 100;
    const status = remaining <= 0 ? 'over' : projected > amount ? 'fast' : projected > amount * 0.85 ? 'close' : 'ok';
    // per-prompt budgets from the daily allowance
    const ppd = Math.max(1, Math.round(+cfg.promptsPerDay) || 10), ratio = Math.max(0, +cfg.replyRatio >= 0 ? +cfg.replyRatio : 3);
    const perPrompt = perDay / ppd;                                          // in the plan's unit
    let p = 0;
    if (unit === 'tokens') p = perPrompt / (1 + ratio);
    else { const pi = +(prices && prices.in) || 0, po = +(prices && prices.out) || 0; p = (pi + ratio * po) > 0 ? perPrompt * 1e6 / (pi + ratio * po) : 0; }
    const cap = ctxMax ? ctxMax * 0.5 : 100000;
    p = Math.min(cap, Math.floor(p / 25) * 25);
    const needsPrices = unit === 'money' && !((+(prices && prices.in)) || (+(prices && prices.out)));
    return {
      unit, amount, used, remaining, pctUsed, pctTime, projected, status, perDay, todayUsed, todayLeft: perDay - todayUsed,
      daysTotal, daysLeft, start, end, perPrompt, needsPrices, ppd, ratio,
      promptBudget: p >= 50 ? p : 0, replyBudget: p >= 50 ? Math.round(p * ratio / 50) * 50 : 0, tooSmall: p < 50,
    };
  }

  /** Pick a model family from a free-text model name, e.g. "gpt-4o", "claude-opus", "llama3.1:8b". */
  function guessFamily(name) {
    const n = String(name || '').toLowerCase();
    if (/claude|anthropic|haiku|sonnet|opus|fable|mythos/.test(n)) return 'claude';
    if (/gpt-?4(?!o|\.1|\.5)|gpt-?3/.test(n)) return 'gpt4';
    if (/gpt|openai|\bo[134]\b|chatgpt|codex/.test(n)) return 'gpt';
    if (/gemini|gemma|google/.test(n)) return 'gemini';
    if (/llama|meta/.test(n)) return 'llama';
    if (/mistral|mixtral|codestral/.test(n)) return 'mistral';
    if (/qwen/.test(n)) return 'qwen';
    if (/deepseek/.test(n)) return 'deepseek';
    if (/grok|xai/.test(n)) return 'grok';
    return 'generic';
  }

  return { PROFILES, IDS, profile, estimate, estimateRange, cost, contextUse, sections, guessFamily, periodBounds, entryValue, plan };
});
