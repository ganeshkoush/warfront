"""mix.py — score + foley + voice for "WARFRONT · Every figure sourced" → out/mix.wav (+ stems)
Two sound families: the ranking storm is *scattered* (detuned glass, random pans, mixed timbres);
WARFRONT's sounds are *one family* (felt ticks and glass taps, all in D dorian, centred).
Run from the library root:  "$LIB/.venv/bin/python" <project>/mix.py
"""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly

D = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.getcwd()
sys.path.insert(0, LIB); sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, compress, limit
import sampler as S

TL = json.load(open(os.path.join(D, 'timeline.json'))); K = TL['K']; DUR = TL['dur']
EV = json.load(open(os.path.join(D, 'events.json')))['ev']
LINES = json.load(open(os.path.join(D, 'lines.json')))
VD = json.load(open(os.path.join(D, 'voices', 'dur.json')))
BEAT = TL['beat']; BAR = TL['bar']
N = int(DUR * SR)
rng = np.random.default_rng(1977); S.seed(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
DPENT = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86]          # D dorian pentatonic: WARFRONT's in-key notes

def sine(f, d, tau, ph=0): return np.sin(2 * np.pi * f * t_(d) + ph) * env_exp(d, tau)
def st(x, pan=0.0):  # mono → (n,2)
    return np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1)

# ─────────── timbres ───────────
def glass(f, v=1.0, d=.45, bright=1.0):
    x = sine(f, d, d * .35) + sine(2 * f, d, d * .18) * .35 * bright + sine(2.76 * f, d, d * .1) * .2 * bright + hp(noise(d), 5000) * env_exp(d, .002) * .25
    return norm(x) * v
def felt(v=1.0, f=320):
    d = .09; return norm(sine(f, d, .018) + lp(noise(d), 1400) * env_exp(d, .006) * .7 + sine(f * 2.01, d, .01) * .3) * v
def tick(v=1.0):
    d = .03; return norm(bp(noise(d), 1500, 3200) * env_exp(d, .0025) + sine(2100, d, .004) * .6) * v
def whoosh(d=.3, lo=500, hi=4000, v=1.0, up=True):
    n = noise(d); out = np.zeros_like(n); L = len(n); step = 480
    for i in range(0, L, step):
        u = i / L; u = u if up else 1 - u; f = lo * (hi / lo) ** u
        w = min(step, L - i); seg = bp(n[max(0, i - 1500):i + w], f * .75, min(f * 1.3, SR / 2 - 100))[-w:]; out[i:i + w] = seg
    return norm(out * np.sin(np.pi * t_(d) / d) ** 1.5) * v
def plop(v=1.0, f0=320):
    d = .08; tt = t_(d); f = f0 * (1 - .5 * tt / d)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .02) + bp(noise(d), 2000, 6000) * env_exp(d, .003) * .4) * v
def flick(v=1.0):
    d = .09; return norm(bp(noise(d), 2200, 7500) * np.sin(np.pi * t_(d) / d) ** .6 * env_exp(d, .05)) * v
def crtoff(v=1.0):
    d = .26; tt = t_(d); f = 5200 * np.exp(-tt * 14) + 180
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .09) * .6 + hp(noise(d), 3000) * env_exp(d, .02) * .3) * v
def press(v=1.0):  # felt mallet + sine drop 55 → 40 Hz
    d = 1.2; tt = t_(d); f = 40 + 15 * np.exp(-tt * 3)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .45) * 1.0 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * env_exp(d, .2) * .35 + lp(noise(d), 900) * env_exp(d, .012) * .5) * v
def tremble(d, v=1.0):
    x = bp(noise(d), 300, 1400) * (t_(d) / d) ** 2
    return norm(x) * v
def shimmer(d=1.6, v=1.0):
    tt = t_(d); env = np.sin(np.pi * tt / d) ** 2
    x = hp(noise(d), 6000) * .25
    for m in (86, 89, 93): x = x + np.sin(2 * np.pi * hz(m) * tt + rng.uniform(0, 6)) * .12
    return norm(x * env) * v
def key(v=1.0):
    d = .06; p = 1 + rng.uniform(-.06, .06)
    return norm(bp(noise(d), 1400 * p, 5200 * p) * env_exp(d, .004) + sine(200 * p, d, .01) * .4) * v
def digit(v=1.0):
    d = .05; return norm(bp(noise(d), 2500, 8000) * env_exp(d, .006) + sine(1760, d, .01) * .3) * v

# ─────────── score ───────────
ev = []
def M(t, inst, p, d, v, pan=0, g=1.0): ev.append((t, inst, p, d, v, pan, g))
# storm: only a low sine pulse (synth, below) — the score proper starts after the silence
# turn: one note, then two
M(K['put0'], 'marimba', 'D3', 1.2, .55, 0, .9)
M(K['land'], 'marimba', 'D4', 1.2, .7, -.1); M(K['land'], 'marimba', 'A4', 1.2, .6, .1); M(K['land'], 'glockenspiel', 'A5', 2.0, .35, 0, .5)
for i, p in enumerate(['E5', 'F5', 'A4']): M(K['land'] + (i + 1) * BEAT * 2, 'marimba', p, .8, .45, (-1) ** i * .2)
PAT = ['D4', 'A4', 'E5', 'F5', 'A4', 'C5', 'E5', 'A4']
for t0, ch in [(K['pull0'], ['D4', 'F4', 'A4', 'E5']), (K['pull0'] + 2 * BAR, ['D4', 'G4', 'A4', 'E5'])]:
    for i, p in enumerate(ch): M(t0, 'vibraphone_bowed', p, 2 * BAR, .35, (i - 1.5) * .25, .55)
# number: chord on the last lock
for p in ['D4', 'A4', 'E5', 'F5']: M(K['locks'][0], 'vibraphone_hard', p, 1.6, .55, 0, .7)
M(K['locks'][0], 'glockenspiel', 'A5', 2.5, .4, 0, .5)
# world: full pattern + vibraphone doubling, chord changes Dm9 → G9 → Am7
for bar, ch in enumerate([['D4', 'F4', 'A4', 'E5'], ['G4', 'B4', 'D5', 'F5'], ['A4', 'C5', 'E5', 'G5']]):
    t0 = K['globe0'] + bar * BAR
    for k in range(8):
        t = t0 + k * BEAT / 2
        if t >= K['btn0']: break
        M(t, 'marimba', PAT[k], .45, .55 + .1 * (k == 0), (k / 7 - .5) * .5)
        if k % 2 == 0: M(t, 'vibraphone_hard', PAT[k], .6, .3, -(k / 7 - .5) * .5, .5)
    for i, p in enumerate(ch): M(t0, 'vibraphone_bowed', p, BAR, .3, (i - 1.5) * .25, .5)
# launch: pad only, then near-silence, then the press chord rings into the title (L-cut)
for i, p in enumerate(['D4', 'A4', 'E5']): M(K['btn0'], 'vibraphone_bowed', p, K['press'] - K['btn0'] - .55, .28, (i - 1) * .3, .45)
for i, p in enumerate(['D4', 'F4', 'A4', 'E5']):
    M(K['press'], 'upright', p, 4.0, .55, (i - 1.5) * .2, .8); M(K['press'], 'vibraphone_bowed', p, 4.6, .35, (i - 1.5) * .3, .5)
M(K['press'], 'marimba', 'D3', 1.5, .8)
for i, p in enumerate(['A5', 'E6', 'D6']): M(K['title0'] + i * BEAT, 'glockenspiel', p, 2.0, .3, (i - 1) * .4, .45)
# end: the one chord everything lands on
for i, p in enumerate(['D4', 'A4', 'E5', 'F5']):
    M(K['mark'], 'upright', p, 5.5, .55, (i - 1.5) * .2, .8); M(K['mark'], 'vibraphone_bowed', p, 6.0, .32, (i - 1.5) * .3, .55)
M(K['mark'], 'glockenspiel', 'D6', 4.0, .35, 0, .5); M(K['mark'], 'marimba', 'D3', 1.5, .7)

# grow: additive ostinato, 8 eighths per bar, one more pair sounding each bar
for bar in range(4):
    t0 = K['pull0'] + bar * BAR; n = [2, 4, 6, 8][bar]
    for k in range(8):
        if k < n: M(t0 + k * BEAT / 2, 'marimba', PAT[k], .45, .5 + .12 * (k == 0), (k / 7 - .5) * .5)

music = S.render(ev, dur=DUR, master=False).astype(np.float64)
music = music[:N] if len(music) >= N else np.pad(music, ((0, N - len(music)), (0, 0)))
music = music + S.room(music, size=.35, mix=.18)
# low sine pulse: storm (beats → 8ths → 16ths, dividing the beat), stops dead at the click
pulse = np.zeros(N)
def pulse_at(t, v):
    x = sine(hz(38) , .22, .07) + sine(hz(50), .22, .05) * .4 + sine(hz(62), .22, .03) * .25
    i = int(t * SR); pulse[i:i + len(x)] += x[:max(0, N - i)] * v
t = 0.0
while t < K['click'] - 1e-6:
    div = 1 if t < 5.0 else 2 if t < 7.5 else 4
    pulse_at(t, .35 + .25 * (t / K['click'])); t += BEAT / div
for k in range(8): pulse_at(K['num0'] + k * BEAT / 2, .25)
for k in range(4): pulse_at(K['btn0'] + k * BEAT, .25)
music += st(pulse)

# ─────────── foley ───────────
fol = np.zeros((N, 2))
storm_n = 0
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'spawn':
        storm_n += 1; pan = float(e.get('pan', 0)); v = .16 + .12 * min(1, t / 10)
        cents = rng.uniform(-40, 40); f = hz(rng.choice([79, 81, 84, 86, 88])) * 2 ** (cents / 1200)
        x = {'notif': lambda: glass(f, 1, .35), 'chart': lambda: flick(), 'rank': lambda: plop(1, 280 * 2 ** (cents / 1200)), 'score': lambda: plop(1, 360)}[e['kind']]()
        add(fol, x, t, v, pan)
    elif ty == 'cursorFly': add(fol, whoosh(.9, 600, 3500), t, .35, .3)
    elif ty == 'windup': add(fol, tremble(.36), t, .25)
    elif ty == 'click': add(fol, felt(1, 300) + np.pad(tick(1), (0, len(felt(1, 300)) - len(tick(1)))), t, .7)
    elif ty == 'retract': add(fol, crtoff(), t, .35, (e['n'] - 1) * .3)
    elif ty == 'collapse': add(fol, crtoff(), t, .4)
    elif ty == 'land': add(fol, felt(1, 220), t, .6); add(fol, glass(hz(74), 1, .8), t, .25)
    elif ty == 'tick': add(fol, felt(1, hz(DPENT[2 + e['n']]) / 2), t, .35); add(fol, glass(hz(DPENT[4 + e['n']]), 1, .4), t, .12)
    elif ty == 'collapseToTile': add(fol, whoosh(.5, 3000, 600, up=False), t, .3)
    elif ty == 'tile': add(fol, glass(hz(DPENT[2 + (e['row'] % 7)]), 1, .25, .6), t, .07, float(e['pan']))
    elif ty == 'gridCollapse': add(fol, whoosh(.4, 4000, 500, up=False), t, .35)
    elif ty == 'numOpen': add(fol, plop(1, 500), t, .3)
    elif ty == 'digit': add(fol, felt(1, 420), t, .4); add(fol, glass(hz(81 + e['n'] * 2), 1, .3), t, .12)
    elif ty == 'numClose': add(fol, crtoff(), t, .35)
    elif ty == 'globeOpen': add(fol, plop(1, 200), t, .3)
    elif ty == 'shimmer': add(fol, shimmer(1.7), t, .18)
    elif ty == 'select': add(fol, tick(1), t, .45); add(fol, glass(hz(81), 1, .5), t, .2)
    elif ty == 'card': add(fol, whoosh(.25, 900, 3000), t, .2, .4)
    elif ty == 'slide': add(fol, whoosh(.6, 400, 2500), t, .25, -.3)
    elif ty == 'libcard': add(fol, felt(1, hz(DPENT[e['n'] % 6 + 1]) / 2), t, .2, (e['n'] / 7 - .5) * .8)
    elif ty == 'btnOpen': add(fol, plop(1, 180), t, .35)
    elif ty == 'press': add(fol, press(), t, .9); add(fol, felt(1, 160), t, .6)
    elif ty == 'markOpen': add(fol, whoosh(.4, 500, 3000), t, .25)
    elif ty == 'key': add(fol, key(), t, .22)
    elif ty == 'crtoff': add(fol, crtoff(1.2), t, .5)
# scramble grains under the number
for k in range(int((K['locks'][0] - K['num0']) * 24)): add(fol, digit(), K['num0'] + k / 24, .05, rng.uniform(-.3, .3))

# ─────────── ambience: room + fan + coil whine (grows with the storm, held under the voice) ───────────
amb = np.zeros(N)
room_ = lp(brown(DUR), 900); room_ = room_ / (np.abs(room_).max() + 1e-9) * .02
amb += room_
tt = np.arange(N) / SR
storm_env = np.clip(tt / K['click'], 0, 1) ** 2 * (tt < K['click'])
fan = lp(hp(noise(DUR), 120), 1800); fan = fan / (np.abs(fan).max() + 1e-9)
amb += fan * .02 * (0.4 + storm_env) * (tt < K['click'])
amb += np.sin(2 * np.pi * 6800 * tt) * .012 * storm_env
amb = st(amb)

# ─────────── voice ───────────
vox = np.zeros((N, 2))
vmask = np.zeros(N)
for l in LINES:
    x, sr = sf.read(os.path.join(D, 'voices', f"{l['id']}.wav"))
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=.3, ratio=3.0)
    i = int(l['t'] * SR); n = min(len(x), N - i)
    vox[i:i + n] += st(x[:n] * .62)
    vmask[i:i + n] = 1
# smooth ducking envelope
k = int(.12 * SR); duck = np.convolve(vmask, np.ones(k) / k, 'same')
music *= (10 ** (-8 / 20 * duck))[:, None]
fol *= (10 ** (-4 / 20 * duck))[:, None]
amb *= (10 ** (-6 / 20 * duck))[:, None]

# ─────────── silences ───────────
def zero(a, b):
    i, j = int(a * SR), int(b * SR)
    for x in (music, fol, amb): x[i:j] = 0
zero(K['click'] + .12, K['silenceEnd'])            # the screen paused: digital zero on every track
# near-silence before the press: room only
i, j = int((K['press'] - .55) * SR), int(K['press'] * SR)
music[i:j] *= np.linspace(1, .02, j - i)[:, None]; fol[i:j] *= .3
zero(K['black'] + .05, DUR)                          # end in silence
# the click's tail is cut to zero cleanly (a short fade so the cut doesn't pop)
i = int((K['click'] + .1) * SR); f = int(.02 * SR)
for x in (music, fol, amb): x[i:i + f] *= np.linspace(1, 0, f)[:, None]

# balance: voice ~10 dB above the music by RMS where voice is present
def rms(x, m=None): x = x if m is None else x[m > .5]; return float(np.sqrt(np.mean(x ** 2) + 1e-12))
target = rms(vox, vmask) / (10 ** (10 / 20))
mr = rms(music, vmask)
if mr > 0: music *= min(4.0, target / mr)
mix_ = music * 1.0 + fol * 1.0 + amb + vox
mix_ = np.stack([limit(mix_[:, 0], .95), limit(mix_[:, 1], .95)], 1)
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'mix.wav'), mix_.astype(np.float32), SR)
for name, x in [('music', music), ('foley', fol), ('ambience', amb), ('voice', vox)]:
    sf.write(os.path.join(D, 'out', f'stem_{name}.wav'), x.astype(np.float32), SR)
# low-end check: 20–120 Hz vs the rest
from numpy.fft import rfft, rfftfreq
m = mix_.mean(1); F = np.abs(rfft(m)) ** 2; fr = rfftfreq(len(m), 1 / SR)
lo = F[(fr > 20) & (fr < 120)].sum(); rest = F[(fr >= 120) & (fr < 8000)].sum()
print(f'mix.wav {DUR}s · storm spawns {storm_n} · low band {10 * np.log10(lo / rest):.1f} dB vs rest')
print('\n'.join(S.credits(['marimba', 'vibraphone_hard', 'vibraphone_bowed', 'glockenspiel', 'upright'])))
