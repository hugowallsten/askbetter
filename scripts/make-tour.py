#!/usr/bin/env python3
"""Builds docs/demos/ASKmessy-tour.mp4: one long video where Messy narrates every demo.
Needs: ffmpeg, rsvg-convert, pip install piper-tts pillow numpy, and a Piper voice (en-us-amy-low.onnx) in VOICE_DIR.
Run: python3 scripts/make-tour.py   (takes a few minutes)"""
import glob, io, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEMOS = os.path.join(ROOT, 'docs', 'demos')
OUT = os.path.join(DEMOS, 'ASKmessy-tour.mp4')
VOICE_DIR = os.environ.get('VOICE_DIR', '/tmp/voice')
WORK = '/tmp/tour'
os.makedirs(WORK, exist_ok=True)
W, H, FPS = 1280, 720, 25

# ------------------------------------------------------------------ the script
INTRO = ("ASKmessy", "Type it messy. Your AI gets it right.", [
    "Hi, I'm Messy.",
    "You write messy, and I do not mind at all.",
    "I tidy your message up and hand your AI a clear task. Let me show you how it works.",
])
CHAPTERS = [
    ('13-connect-any-ai', 'Connect it to your AI', [
        "First, connect me to the AI you already use.",
        "Open the Connect tab and pick your app, for example Claude Desktop.",
        "Press Copy the prompt, paste it into that AI, and send it. The AI sets everything up for you.",
        "Restart the app, and you are ready."]),
    ('09-send-straight-back', 'Write, finish, send', [
        "This is the whole idea. You never leave your AI chat.",
        "Type a rough message, and put at messy in it.",
        "My window opens with a clear version, and your AI waits without using any tokens.",
        "Change anything you like, then press Send. My letter flies off, I eat it, and your AI gets the finished prompt."]),
    ('07-ai-brings-context', 'Your AI brings the context', [
        "Your AI also helps me out.",
        "It fills in what it already knows about your project, like the stack, the files and your rules.",
        "It may ask a couple of short questions too. Your answers go straight into the prompt, and then it is sent."]),
    ('08-auto-send-countdown', 'Auto-send', [
        "Nothing to fix? Do nothing at all.",
        "A short countdown runs, and the prompt sends itself. Any key or click stops it, so you stay in control."]),
    ('14-pick-a-style-with-at', 'Pick a style with @messy', [
        "You can steer how I write.",
        "Put at messy dash and a style word anywhere in your message. As you type, every option pops up as a list.",
        "Research, bug, write and more. You can even make your own style with your AI."]),
    ('01-sloppy-to-build-plan', 'A sloppy idea becomes a plan', [
        "Here is a sloppy idea for an app.",
        "I turn it into a build plan, in phases, with clear points where your AI stops and checks with you.",
        "No more half-finished apps."]),
    ('02-email-costar-templates', 'Emails and writing', [
        "Need an email? Just write what you mean.",
        "I choose a writing template that thinks about who reads it, the tone and the format.",
        "Or press Just tidy up the text, and I only fix the wording."]),
    ('03-bug-report-debug-template', 'Bug reports', [
        "Got a bug? Write it the way you would say it out loud.",
        "I turn it into a debugging workflow. Reproduce the problem, find the root cause, make the smallest fix and verify it."]),
    ('04-research-with-sources', 'Research with sources', [
        "For research, I ask your AI to compare sources and cite everything.",
        "Prefer plain headings over tags? One checkbox changes that, and the prompt updates live."]),
    ('06-phases-and-pause', 'Phases and detail', [
        "In Settings you decide how careful your AI should be.",
        "Pick short, normal or full detail. Choose how many phases to build in, and whether it should pause between them.",
        "Everything updates right away."]),
    ('10-coding-agent-copy', 'For coding agents', [
        "Using a coding agent? Choose the target, like Claude Code or Cursor.",
        "I write the prompt in the format that tool likes best.",
        "Press Copy, paste it in, and go."]),
    ('11-follow-up-lines', 'Follow-ups remember', [
        "Projects are not one message. I keep follow-ups together in a line.",
        "Your AI reports back what it did, so the next prompt builds on it, without you repeating yourself."]),
    ('05-token-budget', 'Token budget', [
        "Tokens cost money, so I count them live.",
        "Set a limit for the prompt and the reply. If it is too long, I shorten it step by step, and show you what I cut."]),
    ('12-monthly-budget-plan', 'Monthly budget', [
        "Enter your plan and what it costs once.",
        "I show how much you have used, and how much you can spend each day to last the month.",
        "Your message and reply limits can follow the plan automatically."]),
    ('15-ask-messy-help-chat', 'Ask Messy', [
        "Stuck? I live in the corner of the app.",
        "Click me and ask a question, like how do I stop the window from popping up.",
        "I answer from built-in help, so you do not need anything connected."]),
]
OUTRO = ("Free and open source", "github.com/hugowallsten/askmessy", [
    "That is ASKmessy.",
    "It is free, it needs no account, and everything stays on your computer.",
    "Download it on GitHub, connect your AI, and type it messy. I will take it from there."])

# ------------------------------------------------------------------ voice
from piper import PiperVoice
VOICE = PiperVoice.load(glob.glob(os.path.join(VOICE_DIR, '*.onnx'))[0])
SR = VOICE.config.sample_rate

def say(text):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        VOICE.synthesize_wav(text, w)
    buf.seek(0)
    with wave.open(buf) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

def narrate(sentences, gap=0.28, lead=0.5):
    """-> (samples, [(text, start, end)]) with times in seconds from chapter start."""
    parts, cues, t = [np.zeros(int(lead * SR), np.float32)], [], lead
    for s in sentences:
        a = say(s)
        cues.append((s, t, t + len(a) / SR)); parts += [a, np.zeros(int(gap * SR), np.float32)]
        t += len(a) / SR + gap
    return np.concatenate(parts), cues

# ------------------------------------------------------------------ art
def font(size, bold=True):
    for p in ['/usr/share/fonts/opentype/inter/Inter-Bold.otf' if bold else '/usr/share/fonts/opentype/inter/Inter-Regular.otf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def messy_variants(px):
    svg = open(os.path.join(ROOT, 'assets', 'logo.svg')).read()
    smile = '<path d="M190 338 Q246 384 318 326" fill="none" stroke="#2e1d05" stroke-width="14" stroke-linecap="round"/>'
    assert smile in svg
    mouths = [smile,
        '<ellipse cx="254" cy="346" rx="26" ry="11" fill="#2e1d05"/>',
        '<ellipse cx="254" cy="352" rx="30" ry="22" fill="#2e1d05"/><ellipse cx="254" cy="366" rx="18" ry="8" fill="#a8452f"/>',
        '<ellipse cx="254" cy="356" rx="34" ry="32" fill="#2e1d05"/><ellipse cx="254" cy="376" rx="22" ry="11" fill="#a8452f"/>']
    eyes_open = ['<circle cx="186" cy="246" r="48" fill="#fbf5da"/>', '<circle cx="326" cy="250" r="42" fill="#fbf5da"/>',
                 '<circle cx="198" cy="254" r="20" fill="#2e1d05"/>', '<circle cx="334" cy="256" r="18" fill="#2e1d05"/>',
                 '<circle cx="205" cy="246" r="6.5" fill="#fbf5da"/>', '<circle cx="340" cy="249" r="5.5" fill="#fbf5da"/>']
    blink = '<path d="M146 252 Q186 280 226 252" fill="none" stroke="#2e1d05" stroke-width="13" stroke-linecap="round"/><path d="M290 256 Q328 282 364 256" fill="none" stroke="#2e1d05" stroke-width="13" stroke-linecap="round"/>'
    out = {}
    for lv, m in enumerate(mouths):
        for bl in (0, 1):
            s = svg.replace(smile, m)
            if bl:
                for e in eyes_open: assert e in s; s = s.replace(e, '')
                s = s.replace(m, m + blink)
            p = os.path.join(WORK, f'm{lv}{bl}.svg'); open(p, 'w').write(s)
            subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), p, '-o', p.replace('.svg', '.png')], check=True)
            out[(lv, bl)] = Image.open(p.replace('.svg', '.png')).convert('RGBA')
    return out

def background():
    y = np.linspace(0, 1, H)[:, None, None]; x = np.linspace(0, 1, W)[None, :, None]
    top, bot = np.array([244, 237, 207]), np.array([226, 214, 165])
    img = top + (bot - top) * y
    vig = 1 - 0.12 * (((x - .5) ** 2 + (y - .5) ** 2) * 2)
    return Image.fromarray(np.clip(img * vig, 0, 255).astype(np.uint8))

DW, DH = 896, 570
def window_assets():
    mask = Image.new('L', (DW, DH), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, DW - 1, DH - 1), 16, fill=255)
    sh = Image.new('RGBA', (DW + 80, DH + 80), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((40, 48, DW + 40, DH + 48), 18, fill=(60, 40, 0, 120))
    return mask, sh.filter(ImageFilter.GaussianBlur(14))

def text_img(text, size, color, maxw, bold=True, pad=(26, 14), box=(42, 34, 18, 225), radius=18):
    f = font(size, bold); words, lines, cur = text.split(), [], ''
    d0 = ImageDraw.Draw(Image.new('RGB', (4, 4)))
    for w in words:
        t = (cur + ' ' + w).strip()
        if d0.textlength(t, font=f) <= maxw - 2 * pad[0]: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    lh = int(size * 1.3); tw = int(max(d0.textlength(l, font=f) for l in lines))
    im = Image.new('RGBA', (tw + 2 * pad[0], lh * len(lines) + 2 * pad[1]), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if box: d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius, fill=box)
    for i, l in enumerate(lines): d.text((pad[0], pad[1] + i * lh), l, font=f, fill=color)
    return im

def paste_alpha(base, im, xy, alpha=1.0):
    if alpha <= 0: return
    if alpha < 1:
        im = im.copy(); a = im.getchannel('A').point(lambda v: int(v * alpha)); im.putalpha(a)
    base.alpha_composite(im, (int(xy[0]), int(xy[1]))) if base.mode == 'RGBA' else base.paste(im, (int(xy[0]), int(xy[1])), im)

def ease(x): x = max(0, min(1, x)); return 1 - (1 - x) ** 3

# ------------------------------------------------------------------ render
def build():
    print('voice...', flush=True)
    scenes = []   # dicts: kind, dur, audio, cues, ...
    a, cues = narrate(INTRO[2]); scenes.append(dict(kind='card', title=INTRO[0], sub=INTRO[1], audio=a, cues=cues, dur=cues[-1][2] + 1.2))
    for i, (name, title, sents) in enumerate(CHAPTERS, 1):
        a, cues = narrate(sents)
        path = os.path.join(DEMOS, name + '.mp4')
        dd = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]))
        dur = max(cues[-1][2] + 1.0, dd * 0.8)
        s = min(1.3, max(0.55, dd / dur))
        scenes.append(dict(kind='demo', title=title, n=i, path=path, dd=dd, speed=s, audio=a, cues=cues, dur=dur))
    a, cues = narrate(OUTRO[2]); scenes.append(dict(kind='card', title=OUTRO[0], sub=OUTRO[1], audio=a, cues=cues, dur=cues[-1][2] + 2.8, outro=True))
    # audio track
    tr = np.concatenate([np.concatenate([sc['audio'], np.zeros(max(0, int(sc['dur'] * SR) - len(sc['audio'])), np.float32)])[:int(sc['dur'] * SR)] for sc in scenes])
    pcm = (np.clip(tr, -1, 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(WORK, 'audio.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    total = sum(sc['dur'] for sc in scenes); print(f'total {total:.1f}s, {len(scenes)} scenes', flush=True)
    return scenes

def render(scenes):
    bg = background().convert('RGBA'); mask, shadow = window_assets()
    var = messy_variants(250); big = messy_variants(380)
    nf = {k: font(22) for k in ['x']}
    out = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                             '-i', os.path.join(WORK, 'audio.wav'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
    tag = text_img('Messy', 24, (255, 246, 214), 300, pad=(18, 6), box=(122, 83, 17, 255), radius=14)
    ntot = len(CHAPTERS)
    for si, sc in enumerate(scenes):
        nfr = int(round(sc['dur'] * FPS))
        # mouth level from the audio envelope
        env = []
        a = sc['audio']; hop = SR // FPS
        for f in range(nfr):
            seg = a[f * hop:(f + 1) * hop]; env.append(float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0)
        mx = max(env) or 1; lv = [0 if e < .06 * mx else 1 if e < .28 * mx else 2 if e < .6 * mx else 3 for e in env]
        sub_imgs = [text_img(c[0], 31, (255, 246, 214), 1160) for c in sc['cues']]
        if sc['kind'] == 'demo':
            rd = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', sc['path'], '-vf', f'fps={FPS},scale={DW}:{DH}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
            cur, curi = None, -1
            ttl = text_img(sc['title'], 25, (60, 40, 5), 290, pad=(4, 4), box=None)
            cnt = text_img(f"Part {sc['n']} of {ntot}", 18, (114, 103, 74), 290, bold=False, pad=(4, 2), box=None)
        for f in range(nfr):
            t = f / FPS
            fr = bg.copy()
            if sc['kind'] == 'demo':
                want = min(int(t * sc['speed'] * FPS), int(sc['dd'] * FPS) - 1)
                while curi < want:
                    raw = rd.stdout.read(DW * DH * 3)
                    if len(raw) < DW * DH * 3: break
                    cur = Image.frombytes('RGB', (DW, DH), raw); curi += 1
                fade = min(1, t / 0.35, (sc['dur'] - t) / 0.35)
                fr.alpha_composite(shadow, (28 - 40, 20 - 40 + 8))
                if cur is not None:
                    w = cur.convert('RGBA'); w.putalpha(mask.point(lambda v: int(v * ease(fade)))); fr.alpha_composite(w, (28, 20))
                # Messy on the right
                bob = math.sin(t * 2.4) * 7; rot = math.sin(t * 1.7) * 2.2
                blink = 1 if (t % 3.6) < 0.14 else 0
                m = var[(lv[f], blink)].rotate(rot, resample=Image.BICUBIC, expand=False)
                sq = 1 + (0.025 if lv[f] >= 2 else 0)
                if sq != 1: m = m.resize((int(250 * sq), int(250 / sq)), Image.BICUBIC)
                fr.alpha_composite(m, (1000 + (250 - m.width) // 2, 70 + int(bob) + (250 - m.height)))
                fr.alpha_composite(tag, (1000 + (250 - tag.width) // 2, 336))
                tin = ease((t - 0.2) / 0.5)
                paste_alpha(fr, cnt, (996, 398 + (1 - tin) * 14), tin); paste_alpha(fr, ttl, (996, 424 + (1 - tin) * 14), tin)
            else:
                bob = math.sin(t * 2.2) * 9; pop = ease(t / 0.7)
                blink = 1 if (t % 3.2) < 0.14 else 0
                m = big[(lv[f], blink)]
                s = 0.4 + 0.6 * pop
                mm = m.resize((int(380 * s), int(380 * s)), Image.BICUBIC).rotate(math.sin(t * 1.6) * 3, resample=Image.BICUBIC)
                fr.alpha_composite(mm, (200 + (380 - mm.width) // 2, 170 + int(bob) + (380 - mm.height) // 2))
                t1 = text_img(sc['title'], 66 if len(sc['title']) < 12 else 52, (46, 40, 25), 640, pad=(0, 0), box=None)
                t2 = text_img(sc['sub'], 34 if len(sc['sub']) < 30 else 26, (123, 83, 17), 560, pad=(0, 0), box=None)
                a1 = ease((t - 0.5) / 0.6); a2 = ease((t - 1.0) / 0.6)
                y1 = 300 - (t1.height + t2.height + 90) // 2
                paste_alpha(fr, t1, (680, y1 + (1 - a1) * 20), a1); paste_alpha(fr, t2, (682, y1 + t1.height + 16 + (1 - a2) * 20), a2)
                if sc.get('outro'):
                    tj = text_img('a JARVD product  \u00b7  MIT licence', 22, (114, 103, 74), 560, bold=False, pad=(0, 0), box=None)
                    paste_alpha(fr, tj, (682, y1 + t1.height + t2.height + 40), ease((t - 2.0) / 0.6))
            # subtitles with fade and rise
            for (txt, s0, s1), im in zip(sc['cues'], sub_imgs):
                if s0 - 0.05 <= t <= s1 + 0.25:
                    a_in = ease((t - (s0 - 0.05)) / 0.28); a_out = min(1, (s1 + 0.25 - t) / 0.25)
                    paste_alpha(fr, im, ((W - im.width) // 2, H - im.height - 14 + (1 - a_in) * 14), min(a_in, a_out))
            out.stdin.write(fr.convert('RGB').tobytes())
        if sc['kind'] == 'demo': rd.stdout.close(); rd.wait()
        print(f'  scene {si + 1}/{len(scenes)} done', flush=True)
    out.stdin.close(); out.wait()

if __name__ == '__main__':
    sc = build(); render(sc); print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')
