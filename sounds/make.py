"""Cuts the recordings of the game out of three public-domain collections and packs them into two files.

    git clone --depth 1 https://github.com/karolpiczak/ESC-50                          (only the clips marked CC0 are used)
    git clone --depth 1 https://github.com/moyuwanq-ai/moyutv-sound-library
    git clone --depth 1 https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds
    python sounds/make.py <folder with the three clones> [folder for the plain cuts]

Writes game/public/sounds/{loops,hits}.mp3, game/src/soundList.ts and sounds/SOURCES.md. Needs numpy, scipy and ffmpeg.
"""
import csv, glob, json, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, stft, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
src = sys.argv[1]
plain = sys.argv[2] if len(sys.argv) > 2 else None

# ---- where everything comes from
moyu = {r['original title']: r for r in csv.DictReader(open(f'{src}/moyutv-sound-library/attribution.csv', encoding='utf-8-sig'))}
esc = {}
for line in open(f'{src}/esc-50/LICENSE', encoding='utf-8'):
    m = re.match(r'- \[(.*?)\.ogg\]: clip derived from (.*?) \((http.*?)\) by (.*?) \[(.*?)\]', line)
    if m: esc[m.group(1)] = m.groups()
files = {os.path.basename(f).rsplit('-', 1)[0]: f for f in glob.glob(f'{src}/esc-50/audio/*.wav')}
used = {}

def load(name):
    """E:clip, M:title or C:path, as mono samples."""
    kind, key = name.split(':', 1)
    if kind == 'E':
        assert esc[key][4] == 'CC0', key
        path, used[name] = files[key], (esc[key][1], esc[key][3], esc[key][2].replace('http://', 'https://'))
    elif kind == 'M':
        r = moyu[key]
        assert 'publicdomain/zero' in r['audio license'], key
        path, used[name] = f"{src}/moyutv-sound-library/{r['file']}", (key, r['creator'], r['source'])
    else:
        path = f'{src}/CC0-Public-Domain-Sounds/{key}'
        used[name] = (os.path.basename(key), 'Kenney' if 'kenney' in key else 'rubberduck', 'https://kenney.nl/assets' if 'kenney' in key else 'https://opengameart.org/users/rubberduck')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)

# ---- small tools
def part(x, a, b): return x[int(a * SR):int(b * SR)].copy()
def bright(x, f, times): return x + high(x, f) * (times - 1) # a phone speaker plays no low tones
def high(x, f): return sosfiltfilt(butter(3, f, 'highpass', fs=SR, output='sos'), x)
def low(x, f): return sosfiltfilt(butter(3, f, 'lowpass', fs=SR, output='sos'), x)
def rate(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def fade(x, a=0.004, b=0.03):
    x = x.copy(); n, m = max(1, int(a * SR)), max(1, int(b * SR))
    x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x
def loud(x, db):
    """The loudest quarter gets this level, and nothing is cut off."""
    f = 1024; n = max(1, len(x) // f); e = np.sort((x[:n * f].reshape(n, -1) ** 2).mean(1))[-max(1, n // 4):]
    y = x * 10 ** (db / 20) / np.sqrt(e.mean() + 1e-12)
    top = np.abs(y).max()
    return np.where(np.abs(y) > 0.6, np.sign(y) * (0.6 + 0.35 * np.tanh((np.abs(y) - 0.6) / 0.35)), y) if top > 0.95 else y
def mix(*parts):
    out = np.zeros(max(int(at * SR) + len(x) for x, at, _ in parts))
    for x, at, g in parts: out[int(at * SR):int(at * SR) + len(x)] += x * g
    return out
def loop(x, cross=0.25):
    """Makes the end flow into the beginning, at the place where both fit best."""
    n = int(cross * SR); look = min(int(0.06 * SR), len(x) // 6); tail = x[-n - look:]; head = x[:n]
    s = np.array([np.dot(tail[k:k + n], head) for k in range(look)]) / np.sqrt(np.convolve(tail ** 2, np.ones(n), 'valid')[:look] + 1e-9)
    k = int(np.argmax(s)); end = len(x) - look - n + k; like = np.clip(s[k] / np.sqrt((head ** 2).sum() + 1e-9), 0, 1)
    t = np.linspace(0, 1, n); up, down = (t, 1 - t) if like > 0.6 else (np.sqrt(t), np.sqrt(1 - t))
    y = x[:end].copy(); y[:n] = head * up + x[end:end + n] * down
    return y
def steady(x, lo, hi, start, base, jump=0.05):
    """An engine that speeds up and slows down is stretched until every explosion has the same distance.
    Follows the pitch between lo and hi Hz, beginning near start, and returns the sound at base Hz."""
    y = resample_poly(x, 1, 8); sr = SR / 8; hop = 48
    f, t, Z = stft(y, sr, nperseg=768, noverlap=768 - hop, nfft=8192)
    A = np.log(np.abs(Z) + 1e-5); grid = np.exp(np.linspace(np.log(lo), np.log(hi), 260))
    score = sum(np.array([np.interp(grid * h, f, A[:, k]) for k in range(A.shape[1])]) * w for h, w in [(1, 1), (2, 0.8), (3, 0.6), (4, 0.5)])
    score = (score - score.mean(1, keepdims=True)) / (score.std(1, keepdims=True) + 1e-6)
    lg = np.log(grid); cost = ((lg[:, None] - lg[None, :]) / jump) ** 2
    best = score[0] - ((lg - np.log(start)) / 0.12) ** 2; back = []
    for s in score[1:]:
        m = best[:, None] - cost; back.append(m.argmax(0)); best = m.max(0) + s
    k = int(best.argmax()); path = [k]
    for b in back[::-1]: k = int(b[k]); path.append(k)
    pitch = np.interp(np.arange(len(x)) / SR, t, np.convolve(np.pad(grid[path[::-1]], 4, 'edge'), np.ones(9) / 9, 'valid'))
    phase = np.cumsum(pitch) / base # where every sample belongs
    out = np.interp(np.arange(0, phase[-1]), phase, x)
    print(f'   pitch {pitch[0]:.0f} to {pitch[-1]:.0f} Hz ({pitch.min():.0f}-{pitch.max():.0f}), {len(out) / SR:.1f} s at {base} Hz')
    # even loudness
    e = np.sqrt(np.convolve(out ** 2, np.ones(4410) / 4410, 'same')); return out * (np.median(e) / (e + 0.15 * np.median(e)))

loops, hits = {}, {}
def L(name, x, db=-20, base=None, cross=0.25): print(name); loops[name] = (loud(loop(x, cross), db), base)
def H(name, x, db=-14, a=0.002, b=0.04): hits.setdefault(name, []).append(loud(fade(x, a, b), db))

# ---- engines. base = explosions per second in the recording, the game changes the speed from there
L('carIdle', high(part(load('E:3-141240-B'), 0.4, 3.0), 18), -20, 26.3)
L('carLow', low(high(steady(part(load('M:sfx-car-start-1'), 5.95, 10.0), 70, 105, 84, 85), 30), 3600), -20, 85)
L('carHigh', high(steady(part(load('E:3-141240-A'), 3.85, 4.98), 90, 240, 135, 160), 35), -20, 160, 0.18)
L('motoIdle', high(part(load('M:hayabusa1'), 6.2, 10.7), 25), -20, 39)
L('motoHigh', high(steady(part(load('M:hayabusa1'), 13.3, 15.4), 60, 220, 90, 140), 35), -20, 140)
L('scooterIdle', bright(high(part(load('E:3-119455-A'), 0.1, 4.9), 25), 450, 3.6), -19, 40)
L('scooterHigh', bright(high(steady(part(load('M:motorbike'), 0.9, 3.7), 70, 125, 82, 95), 30), 450, 3.6), -19, 95)
L('tyres', high(part(load('M:Fast Cars Zipping By'), 0.5, 3.8), 70), -20, None, 0.6)
H('start', high(part(load('M:sfx-car-start-1'), 0.05, 2.1), 40), -18, 0.01, 1.0)

# ---- the city
L('traffic', high(part(load('M:traffic'), 2.0, 16.0), 35), -22, None, 1.5)
L('terrace', high(part(load('M:20131118_people eating_ZoomH2nXY'), 0.7, 8.6), 110), -20, None, 1.0)
L('river', high(part(load('M:water_forest_stream_03_l'), 0.4, 9.1), 90), -20, None, 1.0)
L('tap', high(part(load('M:water flowing from a tap'), 1.3, 5.2), 180), -20, None, 0.6)
L('crickets', high(part(load('E:4-202749-A'), 0.1, 4.9), 2200), -20, None, 0.8)
L('siren', low(high(part(load('E:2-70936-A'), 0.0, 4.98), 300), 5200), -20, None, 0.05)
thrush = load('E:2-122616-A')
for a, b in [(0.02, 1.45), (2.35, 2.95), (3.0, 4.45)]: H('bird', high(part(thrush, a, b), 1500), -18, 0.02, 0.1)
for a, b in [(0.45, 1.25), (3.1, 3.75), (3.9, 4.6)]: H('bird', high(part(load('E:3-181132-A'), a, b), 1900), -20, 0.03, 0.12)
H('bird', high(part(load('M:Birds Chirping 03'), 4.0, 6.2), 2200), -20, 0.05, 0.2)
H('bird', high(part(load('E:4-187769-B'), 2.6, 4.95), 1700), -20, 0.05, 0.2)
glasses = load('M:clink of glasses')
for a, b in [(0.28, 1.1), (1.12, 2.05), (2.08, 3.4)]: H('clink', high(part(glasses, a, b), 300), -20, 0.002, 0.4)
laugh = load('E:1-33658-A')
H('laugh', high(part(laugh, 0.02, 1.45), 150), -20, 0.01, 0.2); H('laugh', high(part(laugh, 2.88, 4.1), 150), -20, 0.01, 0.2)
H('laugh', high(part(load('E:1-36164-B'), 0.0, 1.95), 150), -20, 0.02, 0.25)

# ---- steps
boots = load('M:Footsteps boots')
on = [i for i in range(1, len(boots) // 441) if np.abs(boots[i * 441:(i + 1) * 441]).max() > 0.2 and np.abs(boots[max(0, i * 441 - 5000):i * 441]).max() < 0.12]
for i in on[:8]: H('stepHard', high(boots[max(0, i * 441 - 300):i * 441 + int(0.17 * SR)], 60), -18, 0.002, 0.05)
def peaks(x, gap, level):
    e = np.array([np.abs(x[k * 441:(k + 1) * 441]).max() for k in range(len(x) // 441)]); out = []
    while len(out) < 12 and e.max() > level: k = int(e.argmax()); out.append(k * 441); e[max(0, k - int(gap * 100)):k + int(gap * 100)] = 0
    return sorted(out)
grass = high(load('E:4-218304-A'), 90)
for p in peaks(grass, 0.45, 0.06)[:7]: H('stepGrass', grass[max(0, p - 4000):p + int(0.22 * SR)], -20, 0.03, 0.1)
wet = high(load('E:1-51147-A'), 120)
for p in peaks(wet, 0.38, 0.15)[:6]: H('stepWater', wet[max(0, p - 3000):p + int(0.24 * SR)], -17, 0.02, 0.1)

# ---- cars
door = load('M:car door close high wind')
k = int(2.6 * SR) + int(np.abs(high(door[int(2.6 * SR):int(3.4 * SR)], 400)).argmax())
H('door', high(door[k - int(0.05 * SR):k + int(0.42 * SR)], 75), -12, 0.004, 0.2)
H('crashBig', high(part(load('M:CrashingMetalAndGlass'), 0.2, 3.2), 45), -12, 0.002, 1.2)
P = '75-cc0-breaking-falling-hit-sfx/bfh1_'
for n in ('metal_falling_01', 'metal_falling_02'): H('crash', load(f'C:{P}{n}.ogg'), -14)
H('crash', mix((load('C:100-CC0-SFX/slam_02.ogg'), 0, 1), (load(f'C:{P}metal_hit_02.ogg'), 0.02, 0.6), (load(f'C:{P}misc_06.ogg'), 0.05, 0.5)), -13)
for n in ('E:2-141563-A', 'E:2-173607-A'): x = load(n); H('glass', high(part(x, 0.2 if '1415' in n else 0.02, 1.65), 700), -18, 0.002, 0.5)
H('thud', load(f'C:{P}hit_07.ogg'), -14); H('thud', load(f'C:{P}wood_hit_02.ogg'), -14)
H('kick', load(f'C:{P}wood_hit_01.ogg'), -13)
beeps, honk, long = load('M:Car Horn Beeps'), load('E:4-178402-A'), load('E:2-125520-A')
L('horn', high(part(long, 1.35, 3.0), 150), -18, None, 0.12) # your own car: as long as you press
for x, a, b in [(beeps, 0.38, 0.82), (beeps, 1.0, 1.24), (honk, 0.06, 0.52), (honk, 0.84, 1.98), (long, 3.78, 4.18), (load('E:5-179863-A'), 0.12, 0.8), (load('E:4-175855-A'), 0.1, 1.0)]: H('honk', high(part(x, a, b), 200), -18, 0.004, 0.08)
bell = load('M:Bike bell')
for a, b in [(0.66, 1.75), (2.78, 3.95)]: H('bicycle', high(part(bell, a, b), 800), -20, 0.002, 0.4)
H('bicycle', high(part(load('M:Field recording bicycle bell recording with zoom h5, 44,1 hz mono')if 'Field recording bicycle bell recording with zoom h5, 44,1 hz mono' in moyu else load('M:' + next(k for k in moyu if k.startswith('Field recording bicycle bell'))), 1.42, 2.6), 800), -20, 0.002, 0.5)

# ---- dogs, from big to small
d1, d2, d3, d4, d5, d6 = (load(n) for n in ('E:4-191687-A', 'E:3-155312-A', 'E:4-207124-A', 'E:3-163459-A', 'E:5-208030-A', 'E:2-118964-A'))
for a, b in [(0.22, 1.25), (1.75, 2.15), (4.2, 4.65)]: H('dogBig', high(part(d1, a, b), 100), -15, 0.01, 0.1)
H('dogBig', high(part(d3, 0.02, 1.15), 100), -15, 0.01, 0.1)
for a, b in [(0.0, 1.45), (2.35, 3.25)]: H('dogMid', high(part(d2, a, b), 120), -16, 0.01, 0.1)
H('dogMid', high(part(d6, 0.1, 0.95), 120), -16, 0.01, 0.1)
H('dogSmall', high(part(d4, 0.2, 1.1), 200), -17, 0.01, 0.1)
for a, b in [(0.0, 0.62), (1.2, 1.85), (2.72, 3.75)]: H('dogSmall', high(part(d5, a, b), 200), -17, 0.01, 0.1)

# ---- bells
low1, low2 = load('E:2-56926-A'), load('E:4-125825-B')
H('church', low(rate(part(low1, 1.05, 3.2), 0.8), 5200), -16, 0.002, 1.7); H('church', low(rate(part(low2, 2.24, 4.52), 0.78), 5200), -16, 0.002, 1.8)
ding = load('C:100-CC0-SFX/bell_01.ogg'); H('tram', rate(ding, 0.62), -18, 0.002, 0.8)

# ---- water and the house
H('splashBig', load('M:Big Splash'), -14, 0.002, 0.5); H('splash', load('M:Medium Splash 1'), -16, 0.002, 0.3)
for n in ('05', '01'): H('splash', load(f'C:40-cc0-water-splash-slime-sfx/splash_{n}.ogg'), -17, 0.002, 0.2)
H('pour', high(part(load('E:3-108451-B'), 0.2, 3.1), 200), -20, 0.05, 0.4)
H('flush', high(part(load('E:2-72677-A'), 0.05, 4.6), 70), -17, 0.01, 1.2)
H('coins', high(load('C:kenney_rpgaudio/Audio/handleCoins.ogg'), 300), -19, 0.002, 0.1)

# ---- the stadium
big, warm, gasp = load('M:' + next(k for k in moyu if k.startswith('Large crowd outdoor'))), load('M:crowd_warmup'), load('M:' + next(k for k in moyu if k.startswith('small crowd gasp')))
cheer, hands = load('M:Medium crowd cheering 01'), load('M:cheering and clapping crowd 1')
L('stands', high(part(warm, 3.6, 12.6), 90), -20, None, 1.5)
L('roar', high(part(big, 2.0, 13.0), 120), -20, None, 1.5)
H('goal', fade(mix((part(big, 0.0, 9.0), 0, 1), (part(cheer, 0.1, 5.6), 0.05, 0.9), (rate(part(cheer, 0.1, 5.6), 0.88), 0.4, 0.7), (part(hands, 1.0, 10.0), 0.8, 0.6)), 0.05, 3.5), -13, 0.05, 3.5)
def many(x, *k): return mix(*[(rate(x, q), 0.03 * i, 1) for i, q in enumerate(k)])
H('chance', high(many(part(gasp, 0.05, 2.5), 0.9, 1, 1.07, 0.96), 150), -16, 0.05, 0.9)
H('sad', high(many(rate(part(gasp, 4.2, 6.8), np.interp(0, [0, 1], [0.86, 1])), 0.9, 1, 0.95), 130), -17, 0.12, 1.4)
clap = load('E:1-115920-A')
for a, b in [(1.12, 1.6), (1.93, 2.45), (2.56, 3.0)]: H('clap', high(part(clap, a, b), 150), -17, 0.004, 0.15)
# A referee's whistle has no free recording here, so it is modelled: two close tones, a rolling pea and breath.
t = np.arange(int(0.95 * SR)) / SR; r = np.random.default_rng(4); pea = 0.62 + 0.38 * np.sin(2 * np.pi * (31 * t + 0.15 * np.sin(2 * np.pi * 5 * t)))
tone = np.sin(2 * np.pi * np.cumsum(2870 + 45 * pea) / SR) + 0.8 * np.sin(2 * np.pi * np.cumsum(3120 + 60 * pea) / SR) + 0.12 * np.sin(2 * np.pi * np.cumsum(5900 + 90 * pea) / SR)
H('whistle', (tone * pea + high(r.normal(0, 0.12, len(t)), 2500)) * np.minimum(1, t / 0.02), -18, 0.004, 0.08)

# ---- two long files, with a click at the start that tells where the sounds begin after unpacking
def pack(clips, name, bits):
    gap = int(0.12 * SR); out = [np.zeros(int(0.1 * SR)), np.repeat([0.9, -0.9], 24), np.zeros(int(0.1 * SR))]; at = sum(map(len, out)); where = []
    for x, extra in clips:
        before, after = (x[-extra:], x[:extra]) if extra else (np.zeros(0), np.zeros(0)) # a loop is a little longer on both sides
        where.append(((at + len(before) - int(0.1 * SR)) / SR, len(x) / SR)); block = np.concatenate([before, x, after, np.zeros(gap)]); out.append(block); at += len(block)
    y = np.concatenate(out); assert np.abs(y).max() <= 1, np.abs(y).max()
    path = f'{HERE}/../game/public/sounds/{name}.mp3'; os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', bits, '-map_metadata', '-1', path], input=y.astype(np.float32).tobytes(), check=True)
    print(name, f'{len(y) / SR:.0f} s', f'{os.path.getsize(path) / 1e3:.0f} kB'); return where
wl = pack([(x, int(0.1 * SR)) for x, _ in loops.values()], 'loops', '80k')
order = [(n, x) for n, l in hits.items() for x in l]; wh = pack([(x, 0) for _, x in order], 'hits', '80k')
f3 = lambda v: f'{v:.4f}'.rstrip('0').rstrip('.')
ts = ['// Made by sounds/make.py. Seconds from the click at the start of each file: where a sound begins and how long it is.', '/** Endless sounds. base = explosions per second of an engine in the recording. */', 'export const LOOPS = {']
ts += [f"  {n}: {{ at: {f3(a)}, long: {f3(d)}{f', base: {b}' if b else ''} }}," for (n, (_, b)), (a, d) in zip(loops.items(), wl)] + ['} as const', '/** Single sounds, most of them in several versions. */', 'export const HITS = {']
g = {}
for (n, _), (a, d) in zip(order, wh): g.setdefault(n, []).append(f'[{f3(a)}, {f3(d)}]')
ts += [f"  {n}: [{', '.join(v)}]," for n, v in g.items()] + ['} as const', '']
open(f'{HERE}/../game/src/soundList.ts', 'w').write('\n'.join(ts))
rows = sorted({(a, b, c) for a, b, c in used.values()}, key=lambda r: (r[1].lower(), r[0].lower()))
open(f'{HERE}/SOURCES.md', 'w').write('# Recordings in the game\n\nAll of them are in the public domain (CC0). Thank you to everybody who recorded and shared them. `make.py` cuts them.\n\n| Recording | By | From |\n|---|---|---|\n' + ''.join(f"| {a.replace('|', '/')} | {b} | {c} |\n" for a, b, c in rows))
print(len(rows), 'recordings')
if plain:
    os.makedirs(plain, exist_ok=True)
    for n, x in [(n, x) for n, (x, _) in loops.items()] + [(f'{n}_{i}', x) for n, l in hits.items() for i, x in enumerate(l)]: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', f'{plain}/{n}.wav'], input=x.astype(np.float32).tobytes(), check=True)
