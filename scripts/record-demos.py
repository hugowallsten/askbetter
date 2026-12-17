#!/usr/bin/env python3
"""Records the 13 README demos: scripted real sessions of the ASKmessy UI.

Requires: python3, `pip install playwright && playwright install chromium`, ffmpeg, node.
Usage:    python3 scripts/record-demos.py [demo-number ...]
Output:   docs/demos/NN-name.gif (README) and NN-name.mp4
"""
import json, os, shutil, subprocess, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'demos')
W, H = 1100, 700
os.makedirs(OUT, exist_ok=True)

INIT_JS = r"""
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #pm-cur{position:fixed;z-index:100000;width:20px;height:20px;border-radius:50%;background:rgba(123,83,17,.85);border:2px solid #fff;pointer-events:none;transform:translate(-50%,-50%);transition:transform .08s;left:-50px;top:-50px;box-shadow:0 2px 8px rgba(0,0,0,.5)}
  #pm-cur.down{transform:translate(-50%,-50%) scale(.6)}
  #pm-cap{position:fixed;z-index:100001;bottom:14px;pointer-events:none;left:50%;transform:translateX(-50%);background:#7b5311;color:#fff;padding:7px 18px;border-radius:99px;font:600 15px system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5);max-width:80vw;text-align:center;opacity:0;transition:opacity .25s}
  #pm-cap.on{opacity:1}
  #pm-ret{position:fixed;z-index:100002;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,86vw);background:#0b0d12;border:2px solid #2fd18a;border-radius:14px;padding:16px 20px;color:#e8eaf0;font:13px/1.5 ui-monospace,Consolas,monospace;box-shadow:0 10px 50px rgba(0,0,0,.7);white-space:pre-wrap;display:none}
  #pm-ret b{display:block;color:#2fd18a;font:700 14px system-ui,sans-serif;margin-bottom:8px}`;
  document.addEventListener('DOMContentLoaded', () => {
    document.head.appendChild(css);
    const c = document.createElement('div'); c.id = 'pm-cur'; document.body.appendChild(c);
    const cap = document.createElement('div'); cap.id = 'pm-cap'; document.body.appendChild(cap);
    const ret = document.createElement('div'); ret.id = 'pm-ret'; document.body.appendChild(ret);
    addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => c.classList.add('down'), true);
    addEventListener('mouseup', () => c.classList.remove('down'), true);
  });
})();
"""

class Demo:
    def __init__(self, pw, n, name, locale='en-US', mcp=None, settings=None):
        self.n, self.name, self.locale, self.mcp = n, name, locale, mcp
        self.port = 4950 + n
        self.home = tempfile.mkdtemp(prefix='pm-demo-')
        if settings:
            os.makedirs(os.path.join(self.home, '.askmessy'), exist_ok=True)
            json.dump(settings, open(os.path.join(self.home, '.askmessy', 'settings.json'), 'w'))
        env = dict(os.environ, HOME=self.home, USERPROFILE=self.home, PM_NO_OPEN='1', PM_PORT=str(self.port), PM_CALL_WAIT_S='120')
        args = ['node', os.path.join(ROOT, 'server.js'), '--mcp' if mcp else '--app']
        self.srv = subprocess.Popen(args, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
        time.sleep(0.8)
        if mcp:
            self.srv.stdin.write(json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {'name': 'at', 'arguments': mcp}}) + '\n')
            self.srv.stdin.flush()
        self.browser = pw.chromium.launch()
        self.tmpvid = tempfile.mkdtemp(prefix='pm-vid-')
        self.ctx = self.browser.new_context(viewport={'width': W, 'height': H}, locale=locale,
                                            record_video_dir=self.tmpvid, record_video_size={'width': W, 'height': H},
                                            permissions=['clipboard-read', 'clipboard-write'])
        self.ctx.add_init_script("try{localStorage.setItem('pmFirstDismissed','1')}catch(e){}")
        self.ctx.add_init_script(INIT_JS)
        self.pg = self.ctx.new_page()
        self.pg.goto(f'http://127.0.0.1:{self.port}/')
        self.pg.wait_for_timeout(900)

    # --- helpers ---
    def cap(self, text, ms=1400):
        self.pg.evaluate("t => { const c = document.getElementById('pm-cap'); c.textContent = t; c.classList.add('on'); }", text)
        self.pg.wait_for_timeout(ms)
    def uncap(self):
        self.pg.evaluate("() => document.getElementById('pm-cap').classList.remove('on')")
    def click(self, sel, pause=350):
        el = self.pg.locator(sel).first
        el.scroll_into_view_if_needed()
        b = el.bounding_box()
        self.pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, steps=14)
        self.pg.wait_for_timeout(120)
        self.pg.mouse.down(); self.pg.mouse.up()
        self.pg.wait_for_timeout(pause)
    def type(self, sel, text, delay=38):
        self.click(sel, 100)
        self.pg.keyboard.type(text, delay=delay)
    def set_num(self, sel, value, pause=500):
        self.click(sel, 80)
        self.pg.keyboard.press('Control+A'); self.pg.keyboard.type(str(value), delay=80)
        self.pg.wait_for_timeout(pause)
    def scroll_out(self, to, ms=900):
        self.pg.evaluate("([to, ms]) => { const o = document.getElementById('out'); const from = o.scrollTop, t0 = performance.now(); (function s(){ const k = Math.min(1, (performance.now()-t0)/ms); o.scrollTop = from + (to-from)*k; if (k<1) requestAnimationFrame(s); })(); }", [to, ms])
        self.pg.wait_for_timeout(ms + 200)
    def show_returned(self, hold=3200):
        """Show what the connected AI received (verbatim from the MCP server's reply)."""
        line = self.srv.stdout.readline()
        text = json.loads(line)['result']['content'][0]['text']
        body = text.split('<user_prompt>')[-1].replace('</user_prompt>', '').strip()
        shown = '\n'.join(body.splitlines()[:14]) + ('\n…' if len(body.splitlines()) > 14 else '')
        self.pg.evaluate("t => { const r = document.getElementById('pm-ret'); r.innerHTML = '<b>↩ The connected AI received this and starts working right away</b>'; r.appendChild(document.createTextNode(t)); r.style.display = 'block'; }", shown)
        self.pg.wait_for_timeout(hold)
    def finish(self):
        self.pg.wait_for_timeout(500)
        vpath = self.pg.video.path()
        self.ctx.close(); self.browser.close()
        self.srv.kill()
        base = os.path.join(OUT, f'{self.n:02d}-{self.name}')
        webm = base + '.webm'
        shutil.move(vpath, webm)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', base + '.mp4'], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', webm, '-vf', 'fps=8,scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', base + '.gif'], check=True)
        os.remove(webm)
        shutil.rmtree(self.home, ignore_errors=True); shutil.rmtree(self.tmpvid, ignore_errors=True)
        print(f'  -> {os.path.basename(base)}.gif {os.path.getsize(base + ".gif") // 1024} KB, .mp4 {os.path.getsize(base + ".mp4") // 1024} KB', flush=True)

# ------------------------------------------------------------------ demos
def d01(pw):
    d = Demo(pw, 1, 'sloppy-to-build-plan')
    d.cap('Type it messy, typos and all', 900)
    d.type('#in', 'build an app thats like a todo list with react and supabase. dont make it complicated. has to work on mobile\n- login with google\n- share lists', delay=30)
    d.cap('Live: a phased build plan with stop points', 1800)
    d.scroll_out(520, 1400)
    d.scroll_out(1100, 1400)
    d.finish()

def d02(pw):
    d = Demo(pw, 2, 'email-costar-templates')
    d.cap('Not code? It picks a writing style', 900)
    d.type('#in', 'write a short email to my landlord that the dishwasher is broken, polite but firm, i want it fixed this week', delay=32)
    d.pg.wait_for_timeout(1400)
    d.cap('Switch style with one click: Quick', 300)
    d.pg.select_option('#tplMore', 'rtf'); d.pg.wait_for_timeout(1500)
    d.cap('Structured', 300)
    d.click('.chip[data-id="claude"]', 1500)
    d.cap('Or just clean up the text', 300)
    d.pg.select_option('#tplMore', 'clean'); d.pg.wait_for_timeout(1800)
    d.finish()

def d03(pw):
    d = Demo(pw, 3, 'bug-report-debug-template')
    d.cap('Paste a messy bug report…', 900)
    d.type('#in', 'fix the login bug, it crashes when i press submit with empty password. node + express, dont touch the db code', delay=30)
    d.cap('…get a debugging workflow: reproduce, root cause, minimal fix, verify', 2200)
    d.scroll_out(400, 1300)
    d.finish()

def d04(pw):
    d = Demo(pw, 4, 'research-with-sources')
    d.cap('Research request', 700)
    d.type('#in', 'compare the best laptops for students under 800 usd and find sources', delay=32)
    d.cap('Multiple searches, primary sources, links and dates', 1800)
    d.click('.tabbtn[data-tab="settings"]', 600)
    d.pg.select_option('#format', 'md'); d.cap('Prefer plain headings over tags?', 1700)
    d.scroll_out(300, 900)
    d.finish()

def d05(pw):
    d = Demo(pw, 5, 'token-budget', settings={'phases': 6, 'priceIn': 3, 'priceOut': 15, 'tokModel': 'claude', 'replyBudget': 1500})
    d.cap('A big step-by-step message…', 500)
    d.type('#in', 'build a todo app with react and supabase, login with google, shared lists, must work on mobile', delay=26)
    d.pg.wait_for_timeout(900)
    d.cap('Token calculator: range, context use and cost for your model', 1800)
    d.pg.select_option('#tokModel', 'gpt'); d.pg.wait_for_timeout(1300)
    d.cap('Pick another model: the numbers change', 400)
    d.pg.select_option('#tokModel', 'llama'); d.pg.wait_for_timeout(1500)
    d.click('.tabbtn[data-tab="budget"]', 600)
    d.cap('Set a size limit for the message: 600', 400)
    d.set_num('#budget', 600, 1500)
    d.cap('300: it trims the least important parts first', 400)
    d.set_num('#budget', 300, 1900)
    d.cap('150: falls back to a short style', 400)
    d.set_num('#budget', 150, 2100)
    d.finish()

def d06(pw):
    d = Demo(pw, 6, 'phases-and-pause')
    d.type('#in', 'build a personal finance tracker with python', delay=32)
    d.click('.tabbtn[data-tab="settings"]', 600)
    d.cap('How many build phases? 2…', 400)
    d.set_num('#phases', 2, 1200)
    d.cap('…or 7', 300)
    d.set_num('#phases', 7, 1300)
    d.scroll_out(700, 1000)
    d.cap('"Pause between phases" tells the AI to wait for your OK', 400)
    d.click('#pause', 1500)
    d.click('.seg button[data-v="short"]', 1200)
    d.cap('Short detail level for quick jobs', 1300)
    d.finish()

def d07(pw):
    d = Demo(pw, 7, 'ai-brings-context', mcp={
        'text': 'add dark mode to my settings page',
        'context': 'Repo: shop-dashboard. Stack: Next.js 15, TypeScript strict, Tailwind. Theme tokens live in /styles/tokens.css. Settings page: /app/settings/page.tsx. Rule from CLAUDE.md: no new dependencies without asking.',
        'questions': ['Follow the system theme or only a manual toggle?', 'Should the choice persist per user?'],
        'template': 'phased', 'phases': 3})
    d.cap('You typed "@messy add dark mode…" in Claude. It opens ASKmessy', 1700)
    d.cap('Claude already filled in what it knows about your project', 2000)
    d.type('.q input >> nth=0', 'Follow the system theme, with a manual override', delay=30)
    d.type('.q input >> nth=1', 'Yes, store it in the user profile', delay=30)
    d.cap('Your answers become part of the prompt. Claude waits, no tokens spent', 1900)
    d.click('#send', 3100)
    d.show_returned(3600)
    d.finish()

def d08(pw):
    d = Demo(pw, 8, 'auto-send-countdown', settings={'autoSend': 4}, mcp={
        'text': 'write a friendly welcome message for my app askmessy, not too long',
        'context': 'ASKmessy: a local MCP server + window that rewrites sloppy prompts. Users write in any language.',
        'template': 'rtf'})
    d.cap('Auto-send: nothing to fix? Do nothing, and it sends', 1700)
    d.pg.wait_for_timeout(3300)
    d.show_returned(3600)
    d.finish()

def d09(pw):
    d = Demo(pw, 9, 'send-straight-back', mcp={
        'text': 'summarize this contract and tell me the risks',
        'template': 'auto'})
    d.cap('In your AI chat, type:  @messy summarize this contract and tell me the risks', 2200)
    d.cap('ASKmessy opens with a clear version. Your AI waits and uses no tokens', 2000)
    d.type('#extra', 'focus on payment terms and termination', delay=30)
    d.cap('Tweak anything you like, then press Send', 1200)
    d.click('#send', 500)
    d.cap('Your finished prompt becomes a letter. Messy eats it and delivers it', 2700)
    d.show_returned(3800)
    d.cap('It goes straight back to your AI, which starts working', 1500)
    d.finish()

def d10(pw):
    d = Demo(pw, 10, 'coding-agent-copy')
    d.type('#in', 'refactor the payment module, keep the public api, add tests', delay=30)
    d.click('.tabbtn[data-tab="settings"]', 600)
    d.cap('Target: a coding agent (Claude Code, Cursor)', 300)
    d.pg.select_option('#target', 'agent'); d.pg.wait_for_timeout(1000)
    d.scroll_out(2000, 1200)
    d.cap('Edit the result by hand if you like…', 300)
    d.click('#out', 200); d.pg.keyboard.press('Control+End'); d.pg.keyboard.type('\n\nAlso update the changelog.', delay=25)
    d.pg.wait_for_timeout(500)
    d.cap('…then copy it anywhere', 300)
    d.click('#copy', 1800)
    d.finish()

def d11(pw):
    d = Demo(pw, 11, 'follow-up-lines')
    d.cap('Start a project: name it and tag it', 900)
    d.type('#in', 'build a webshop for selling servers with next.js and stripe', delay=26)
    d.type('#lineTitle', 'Server shop', delay=40)
    d.type('#lineTag', 'webshop', delay=40)
    d.cap('Copy it (or press Send: the AI starts right away)', 500)
    d.click('#copy', 1200)
    d.cap('The AI answers. Paste its answer, or let it report back itself over MCP', 1200)
    d.click('#lineMore', 500)
    d.type('#lineReply', 'Created a Next.js project with a product list and cart.\n- pages done\n- still open: payments', delay=22)
    d.click('#lineSave', 900)
    d.click('#lineMore', 400)
    d.cap('Now a short follow-up…', 500)
    d.click('#clear', 300)
    d.type('#in', 'add stripe payments', delay=45)
    d.cap('…and the message carries what the AI already did: no repeated work', 2600)
    d.scroll_out(300, 800)
    d.finish()

def d12(pw):
    d = Demo(pw, 12, 'monthly-budget-plan', settings={'planAmount': 20, 'planUnit': 'money', 'priceIn': 3, 'priceOut': 15, 'tokModel': 'claude', 'planPromptsPerDay': 10})
    now = int(time.time() * 1000)
    ent = [{'t': now - (i + 1) * 86400000 + 3600000, 'pt': 1500, 'rt': 4500, 'c': 0.6, 'src': 'send', 'model': 'claude'} for i in range(12)]
    json.dump(ent, open(os.path.join(d.home, '.askmessy', 'usage.json'), 'w'))
    d.pg.reload(); d.pg.wait_for_timeout(900)
    d.cap('Tell it your monthly budget and prices once', 700)
    d.click('.tabbtn[data-tab="budget"]', 1500)
    d.cap('It tracks usage and shows your pace for the month', 2200)
    d.cap('Fair share per day, and the budgets that make it last', 2200)
    d.click('#autoBudget', 900)
    d.click('.tabbtn[data-tab="budget"]', 500)
    d.type('#in', 'summarize this contract and list the risks', delay=38)
    d.cap('Auto-fit: message and reply limits follow your plan', 2200)
    d.finish()

def d13(pw):
    d = Demo(pw, 13, 'connect-any-ai')
    d.cap('Connect any AI in 3 steps', 800)
    d.click('.tabbtn[data-tab="connect"]', 900)
    d.cap('1. Pick your app', 400)
    d.click('.appbtn:nth-child(3)', 1200)
    d.cap('2. Copy the ready-made message…', 400)
    d.click('#connCopy', 1400)
    d.cap('3. Paste it into that AI, restart it, type: @messy say hello', 2600)
    d.finish()

def d14(pw):
    d = Demo(pw, 14, 'pick-a-style-with-at')
    d.cap('Type @messy, then a style name, to pick how Messy rewrites it', 1600)
    d.type('#in', '@messy research best CRM for a small coffee shop', delay=30)
    d.cap('@messy research ...  gives a research prompt with sources', 2200)
    d.pg.fill('#in', ''); d.pg.wait_for_timeout(300)
    d.type('#in', '@messy bug login crashes on mobile after the update', delay=30)
    d.cap('@messy bug ...  gives a debugging workflow', 2200)
    d.pg.fill('#in', ''); d.pg.wait_for_timeout(300)
    d.type('#in', '@messy write email to Anna, the delivery is two days late', delay=30)
    d.cap('@messy write ...  gives a well-structured email prompt', 2200)
    d.click('.tabbtn[data-tab="styles"]', 900)
    d.cap('Or save your own styles. Your AI can write them for you', 2400)
    d.finish()

def d15(pw):
    d = Demo(pw, 15, 'ask-messy-help-chat')
    d.cap('Questions? Messy lives in the corner. Click him to open the help chat', 2000)
    d.click('#messyBtn', 900)
    d.type('#chatIn', 'how do I stop the window popping up', delay=32)
    d.pg.keyboard.press('Enter'); d.pg.wait_for_timeout(1800)
    d.cap('Ready-made answers to the most common questions. Click Messy again to close', 1800)
    d.type('#chatIn', 'is it free?', delay=40)
    d.pg.keyboard.press('Enter'); d.pg.wait_for_timeout(2200)
    d.click('#messyBtn', 900)
    d.finish()

DEMOS = [d01, d02, d03, d04, d05, d06, d07, d08, d09, d10, d11, d12, d13, d14, d15]

if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    want = {int(a) for a in sys.argv[1:]} or set(range(1, 16))
    with sync_playwright() as pw:
        for i, fn in enumerate(DEMOS, 1):
            if i in want:
                print(f'demo {i}: {fn.__name__}', flush=True)
                fn(pw)
