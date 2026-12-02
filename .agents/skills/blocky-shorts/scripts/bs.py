#!/usr/bin/env python3
"""Blocky Shorts — audio + assembly CLI (needs: python3, numpy, ffmpeg).

  bs.py init     <project>                       scaffold folders + starter story.json
  bs.py script   <project>                       export voice-over scripts (build/vo_script*.txt)
  bs.py estimate <project> [--speed 1.0]         timing without VO (build/timing.json)
  bs.py align    <project> [--audio audio/vo.mp3] [--alignment el.json | --srt subs.srt] [--timestamp-speed 1.15]
                                                 timing from the real voice-over (build/timing.json)
  bs.py mix      <project> [--music audio/music.mp3] [--music-db -23] [--sfx-db -4] [--vo-db 0] [--no-sfx]
                                                 build/mix.wav from VO + sound events + music (ducked)
  bs.py encode   <project> [--out out/final.mp4] [--crf 15] [--no-audio | --final [--mixed-audio]]
                                                 PNG/JPEG frames + original aligned voice -> MP4
  bs.py sfx-pack [--out DIR]                     (re)generate the default synthesized SFX pack
"""
import hashlib, html, json, os, re, sys, subprocess, math, random, unicodedata
from pathlib import Path

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
VOICE_EXTENSIONS = ('.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac')

def digest(path):
    with open(path, 'rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest() if hasattr(hashlib, 'file_digest') else hashlib.sha256(f.read()).hexdigest()

def read_json(path):
    with open(path, encoding='utf-8-sig') as f:
        return json.load(f)

def project_path(proj, path):
    return os.path.join(proj, path)

def find_voice(proj):
    folder = Path(proj) / 'audio'
    candidates = sorted(p for p in folder.glob('vo*') if p.is_file() and p.suffix.lower() in VOICE_EXTENSIONS)
    if len(candidates) > 1:
        sys.exit('Several voice files found. Select the exact recording with align --audio.')
    return str(candidates[0]) if candidates else None

def args_of(argv):
    pos, opt = [], {}
    i = 0
    while i < len(argv):
        a = argv[i]
        if a.startswith('--'):
            k = a[2:]
            if i + 1 < len(argv) and not argv[i + 1].startswith('--'): opt[k] = argv[i + 1]; i += 1
            else: opt[k] = True
        else: pos.append(a)
        i += 1
    return pos, opt

def load_story(proj):
    with open(os.path.join(proj, 'story.json')) as f: return json.load(f)

def lines_of(story):
    out = []
    for si, sh in enumerate(story['shots']):
        for l in sh.get('lines', []):
            o = {'text': l} if isinstance(l, str) else dict(l)
            o['shot'] = si; out.append(o)
    return out

def plain(t): return (t or '').replace('*', '')

def need_numpy():
    try:
        import numpy as np; return np
    except ImportError:
        sys.exit('numpy is required: pip install numpy')

def ffmpeg_decode(path, sr=SR, mono=True):
    np = need_numpy()
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1' if mono else '2', '-ar', str(sr), '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32).copy()
    return a if mono else a.reshape(-1, 2)

def write_wav(path, x, sr=SR):
    np = need_numpy(); import wave
    x = np.clip(x, -1, 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype('<i2').tobytes())

# ------------------------------------------------------------------ init
STARTER = {
  "title": "My Short", "fps": 30,
  "style": {"caption": {"size": 50, "y": 0.725}, "clapBursts": True},
  "cast": {"hero": {"preset": "bob"}},
  "shots": [
    {"set": "plaza", "mood": "day", "lines": ["In this town,", "every time you *sneeze...*"],
     "cast": {"hero": {"spot": "front", "do": [{"do": "walk", "at": 0, "to": [-2, 0, 9], "dur": 0.8}]}},
     "extras": {"walkers": 6}, "camera": {"on": "hero", "shot": "full", "move": "push"},
     "fx": [{"punch": 0.18, "at": "sneeze..."}]}
  ]
}
def cmd_init(proj):
    for d in ['audio', 'sfx', 'build', 'out']: os.makedirs(os.path.join(proj, d), exist_ok=True)
    p = os.path.join(proj, 'story.json')
    if not os.path.exists(p):
        with open(p, 'w') as f: json.dump(STARTER, f, indent=1)
    print(f'project ready: {proj}\n  story.json   (edit me)\n  audio/       put vo.mp3 (voice-over) and optional music.mp3 here\n  sfx/         optional: your own sound files, named like the events (whoosh.wav, clap.mp3 ...)')

# ------------------------------------------------------------------ VO script export
def cmd_script(proj):
    st = load_story(proj); L = lines_of(st); os.makedirs(os.path.join(proj, 'build'), exist_ok=True)
    shots = {}
    for l in L: shots.setdefault(l['shot'], []).append(plain(l.get('text', '')).strip())
    paragraphs = [' '.join(' '.join(chunks).split()) for chunks in shots.values()]
    paragraphs = [p for p in paragraphs if p]
    # v3/v4 (audio tags) version: one paragraph per shot -> natural pauses at line breaks
    v3 = '\n'.join(paragraphs)
    # v2 / flash version: explicit short breaks between shots
    v2 = ' <break time="0.25s" /> '.join(paragraphs)
    plain_txt = ' '.join(paragraphs)
    for name, txt in [('vo_script.txt', v3), ('vo_script_v2_breaks.txt', v2), ('vo_transcript.txt', plain_txt)]:
        with open(os.path.join(proj, 'build', name), 'w') as f: f.write(txt + '\n')
    words = len(plain_txt.split())
    print(f'wrote build/vo_script.txt (Eleven v3/v4: paste as is), build/vo_script_v2_breaks.txt (Multilingual v2 / Flash), build/vo_transcript.txt')
    print(f'{words} words  ~{words / 2.9:.1f}s at a brisk narration pace\n')
    print(v3)

# ------------------------------------------------------------------ estimate (no VO)
def est_line(text, speed=1.0):
    p = plain(text).strip()
    if not p: return 0.5
    words = len(p.split()); d = 0.1 + words * 0.25
    if re.search(r'[.!?]["\']?$', p): d += 0.12
    if re.search(r'(\.\.\.|…)$', p): d += 0.2
    if p.endswith(','): d += 0.05
    return max(0.32, d) / speed

def cmd_estimate(proj, opt):
    st = load_story(proj); L = lines_of(st); speed = float(opt.get('speed', st.get('speed', 1.0)))
    t = st.get('lead', 0); out = []
    for si, sh in enumerate(st['shots']):
        ls = [l for l in L if l['shot'] == si]
        for l in ls:
            d = l.get('dur') or est_line(l.get('text', ''), speed)
            out.append({'text': l.get('text', ''), 'start': round(t, 3), 'end': round(t + d, 3)}); t += d + l.get('pause', 0)
        t += sh.get('hold', 0) if ls else sh.get('dur', 1)
    save_timing(proj, out, 'estimate', None)

def save_timing(proj, lines, source, total, words=None, audio=None):
    os.makedirs(os.path.join(proj, 'build'), exist_ok=True)
    d = {'source': source, 'lines': lines}
    if total: d['total'] = total
    if words: d['words'] = words
    if audio: d['audio'] = {'path': os.path.relpath(audio, proj), 'sha256': digest(audio)}
    path = os.path.join(proj, 'build', 'timing.json')
    with open(path + '.tmp', 'w', encoding='utf-8') as f: json.dump(d, f, indent=1, ensure_ascii=False)
    os.replace(path + '.tmp', path)
    print(f'build/timing.json  ({source}, {len(lines)} lines' + (f', audio {total:.2f}s' if total else '') + ')')
    for i, l in enumerate(lines): print(f'  {i:2d}  {l["start"]:6.2f}–{l["end"]:6.2f}  {l["text"]}')

# ------------------------------------------------------------------ alignment
def is_word_char(char):
    return unicodedata.category(char)[0] in 'LMN' or char in "'’\u200c\u200d"

def token_spans(text):
    start = None
    for i, char in enumerate(text):
        if is_word_char(char):
            if start is None:
                start = i
        elif start is not None:
            yield start, i, text[start:i]
            start = None
    if start is not None:
        yield start, len(text), text[start:]

def tokens(text):
    text = plain(text)
    result = []
    for _, end, word in token_spans(text):
        suffix = re.match(r'[.,!?…]+', text[end:])
        result.append(word + (suffix[0] if suffix else ''))
    return result

def syllables(word):
    w = re.sub(r"[^a-z]", '', word.lower())
    if not w: return 1.0
    groups = re.findall(r'[aeiouy]+', w); n = len(groups)
    if w.endswith('e') and n > 1 and not w.endswith(('le', 'ee')): n -= 1
    if re.search(r'\d', word): n = max(n, len(word))
    return max(1, n) + 0.15 * len(w) / 4

def speech_segments(x, sr=16000):
    np = need_numpy()
    hop = int(sr * .01); win = int(sr * .03)
    n = max(1, (len(x) - win) // hop)
    e = np.array([np.sqrt(np.mean(x[i * hop:i * hop + win] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(e + 1e-9)
    k = 5; dbs = np.convolve(db, np.ones(k) / k, mode='same')
    floor = np.percentile(dbs, 10); peak = np.percentile(dbs, 95)
    thr = floor + max(6, (peak - floor) * .28)
    act = dbs > thr
    segs = []; i = 0
    while i < n:
        if act[i]:
            j = i
            while j < n and act[j]: j += 1
            segs.append([i * .01, j * .01]); i = j
        else: i += 1
    merged = []
    for s in segs:
        if merged and s[0] - merged[-1][1] < .07: merged[-1][1] = s[1]
        else: merged.append(s)
    return [s for s in merged if s[1] - s[0] > .05], thr

def align_by_energy(words, x, sr=16000):
    """Map words onto detected speech: DP matches silences to likely word boundaries (punctuation / line ends)."""
    np = need_numpy()
    segs, _ = speech_segments(x, sr)
    if not segs: sys.exit('no speech detected in the audio')
    wts = [syllables(w['w']) for w in words]; cum = np.cumsum([0] + wts); total_w = cum[-1]
    seg_d = [b - a for a, b in segs]; Ts = sum(seg_d)
    # gaps between segments with their position in "speech time"
    gaps = []; acc = 0
    for i in range(len(segs) - 1):
        acc += seg_d[i]; gaps.append({'s': acc / Ts, 'len': segs[i + 1][0] - segs[i][1], 'i': i})
    K = len(words) - 1
    bpos = [cum[k + 1] / total_w for k in range(K)]
    bonus = [(2.0 if words[k].get('lineEnd') else 0) + (1.5 if re.search(r'[.!?…]$', words[k]['w']) else .8 if words[k]['w'].endswith(',') else 0) for k in range(K)]
    J = len(gaps); INF = 1e9
    def bscore(k):
        w = words[k]['w']
        if re.search(r'(\.\.\.|…|[.!?])$', w): return 1.0
        if w.endswith(','): return .6
        if words[k].get('lineEnd'): return .35
        return .08
    BS = [bscore(k) for k in range(K)]
    GS = [min(g['len'], .5) / .5 for g in gaps]
    A = float(os.environ.get('BS_ALIGN_A', 60))
    # edit-distance DP: match gap i <-> boundary k, or skip a boundary (no pause there), or skip a gap (pause inside a phrase)
    dp = np.full((J + 1, K + 1), INF); bt = np.zeros((J + 1, K + 1), dtype=np.int8); dp[0, 0] = 0
    for i in range(J + 1):
        for k in range(K + 1):
            if i == 0 and k == 0: continue
            best = INF; how = 0
            if i > 0 and k > 0:
                c = dp[i - 1, k - 1] + A * (bpos[k - 1] - gaps[i - 1]['s']) ** 2 - float(os.environ.get('BS_BONUS', 1.2)) * GS[i - 1] * BS[k - 1]
                if c < best: best, how = c, 1
            if k > 0:
                c = dp[i, k - 1] + float(os.environ.get('BS_MISS', .9)) * BS[k - 1]
                if c < best: best, how = c, 2
            if i > 0:
                c = dp[i - 1, k] + float(os.environ.get('BS_EXTRA0', .25)) + float(os.environ.get('BS_EXTRA', 1.0)) * GS[i - 1]
                if c < best: best, how = c, 3
            dp[i, k] = best; bt[i, k] = how
    anchors = {}; i, k = J, K
    while i > 0 or k > 0:
        h = bt[i, k]
        if h == 1: anchors[k - 1] = gaps[i - 1]; i -= 1; k -= 1
        elif h == 2: k -= 1
        else: i -= 1
    # convert anchors to real-time boundaries; interpolate the rest inside speech time
    def speech_to_real(s):
        s = min(max(s, 0), 1) * Ts; acc = 0
        for a, b in segs:
            d = b - a
            if s <= acc + d + 1e-9: return a + (s - acc)
            acc += d
        return segs[-1][1]
    # boundary k in speech-time: anchored -> gap position; else interpolate between anchors by weights
    keys = sorted(anchors)
    pts = [(-1, 0.0)] + [(k, anchors[k]['s']) for k in keys] + [(K, 1.0)]
    bs = []
    for k in range(K):
        if k in anchors: bs.append(anchors[k]['s']); continue
        lo = max(p for p in pts if p[0] < k); hi = min(p for p in pts if p[0] > k)
        wlo = cum[lo[0] + 1] if lo[0] >= 0 else 0; whi = cum[hi[0] + 1] if hi[0] < K else total_w
        f = (cum[k + 1] - wlo) / max(1e-9, whi - wlo); bs.append(lo[1] + (hi[1] - lo[1]) * f)
    out = []
    for i, w in enumerate(words):
        if i == 0: st = segs[0][0]
        elif (i - 1) in anchors: st = segs[anchors[i - 1]['i'] + 1][0]
        else: st = speech_to_real(bs[i - 1])
        if i == K: en = segs[-1][1]
        elif i in anchors: en = segs[anchors[i]['i']][1]
        else: en = speech_to_real(bs[i])
        out.append({'w': w['w'], 'start': round(st, 3), 'end': round(max(en, st + .05), 3)})
    return out, segs, len(anchors)

def norm(word):
    return ''.join(c for c in unicodedata.normalize('NFKC', word).casefold() if unicodedata.category(c)[0] in 'LMN')

def match_words(words, source):
    source = [word for word in source if norm(word['w'])]
    for i, (expected, timed) in enumerate(zip(words, source), 1):
        if norm(expected['w']) != norm(timed['w']):
            raise ValueError(f'word {i}: script has {expected["w"]!r}, timestamps have {timed["w"]!r}')
    if len(source) != len(words):
        i = min(len(source), len(words))
        expected = repr(words[i]['w']) if i < len(words) else 'end of script'
        timed = repr(source[i]['w']) if i < len(source) else 'end of timestamps'
        raise ValueError(f'word {i + 1}: script has {expected}, timestamps have {timed}')
    return source

def unspoken_markup(text):
    return re.sub(r'<[^>]*>|\[[^\[\]]*\]', lambda m: ' ' * len(m[0]), text)

def split_timed_text(text, start, end):
    parts = tokens(unspoken_markup(text))
    if not parts:
        return []
    weights = [syllables(part) for part in parts]
    scale = (end - start) / sum(weights)
    result = []
    for part, weight in zip(parts, weights):
        boundary = start + weight * scale
        result.append({'w': part, 'start': start, 'end': boundary})
        start = boundary
    return result

def words_from_eleven(js, words):
    if js.get('words'):
        source = []
        for row in js['words']:
            source.extend(split_timed_text(row['text'], row['start'], row['end']))
        return match_words(words, source)
    candidates = [data for data in (js.get('normalized_alignment'), js.get('alignment'), js) if data and 'characters' in data]
    if not candidates:
        raise ValueError('no word or character timing in the ElevenLabs JSON')
    for data in candidates:
        try:
            ch = data['characters']
            starts = data.get('character_start_times_seconds')
            ends = data.get('character_end_times_seconds')
            if starts is None or ends is None:
                starts = [x / 1000 for x in data['char_start_times_ms']]
                ends = [x / 1000 for x in data['char_end_times_ms']]
            if len(ch) != len(starts) or len(ch) != len(ends):
                raise ValueError('ElevenLabs character and time arrays have different lengths')
            source = []
            expanded = [(char, a, b) for group, a, b in zip(ch, starts, ends) for char in group]
            spoken = unspoken_markup(''.join(row[0] for row in expanded))
            for a, b, word in token_spans(spoken):
                source.append({'w': word, 'start': expanded[a][1], 'end': expanded[b - 1][2]})
            return match_words(words, source)
        except (ValueError, KeyError, TypeError) as error:
            last_error = error
    raise ValueError(str(last_error))

def words_from_srt(path, words):
    def seconds(parts):
        h, m, s, fraction = parts
        return int(h) * 3600 + int(m) * 60 + int(s) + float('0.' + fraction)

    txt = Path(path).read_text(encoding='utf-8-sig')
    stamp = r'(\d+):(\d+):(\d+)[,.](\d{1,3})'
    cues = []
    for block in re.split(r'\n\s*\n', txt.strip()):
        split = block.splitlines()
        for i, line in enumerate(split):
            match = re.match(stamp + r'\s*-->\s*' + stamp, line)
            if match:
                start, end = seconds(match.groups()[:4]), seconds(match.groups()[4:])
                cues.extend(split_timed_text(html.unescape(' '.join(split[i + 1:])), start, end))
                break
    return match_words(words, cues)

def validate_bounds(items, total, text_key, tolerance=0):
    previous = 0
    for i, item in enumerate(items, 1):
        start, end = item['start'], item['end']
        if not math.isfinite(start) or not math.isfinite(end) or not 0 <= start <= end <= total + tolerance:
            raise ValueError(f'invalid timing for {text_key} {i}: {start:.3f}–{end:.3f}s, audio {total:.3f}s')
        if start + 1e-6 < previous:
            raise ValueError(f'{text_key} {i} starts before the preceding {text_key}')
        if end <= start and norm(item.get('text', item.get('w', ''))):
            raise ValueError(f'{text_key} {i} has zero duration')
        previous = start

def fill_silent_lines(lines, total):
    cursor = 0
    while cursor < len(lines):
        if lines[cursor]['start'] is not None:
            cursor += 1
            continue
        first = cursor
        while cursor < len(lines) and lines[cursor]['start'] is None:
            cursor += 1
        stop = lines[cursor]['start'] if cursor < len(lines) else total
        start = lines[first - 1]['end'] if first else 0
        start = min(start, stop)
        step = (stop - start) / (cursor - first)
        for i in range(first, cursor):
            lines[i].update(start=start + (i - first) * step, end=start + (i + 1 - first) * step)

def cmd_align(proj, opt):
    story_lines = lines_of(load_story(proj))
    apath = project_path(proj, opt['audio']) if opt.get('audio') else find_voice(proj)
    if not apath:
        sys.exit('no voice-over found: put it at audio/vo.mp3 or pass --audio')
    if opt.get('alignment') and opt.get('srt'):
        sys.exit('choose either --alignment or --srt')
    speed = float(opt.get('timestamp-speed', 1))
    if not math.isfinite(speed) or speed <= 0:
        sys.exit('--timestamp-speed must be positive')
    if 'timestamp-speed' in opt and not (opt.get('alignment') or opt.get('srt')):
        sys.exit('--timestamp-speed is for imported timestamps')
    voice = ffmpeg_decode(apath, 16000)
    total = len(voice) / 16000
    if len(voice) < 800 or max(abs(voice.min()), abs(voice.max())) < .001:
        sys.exit('voice-over is empty, too short, or effectively silent')
    words = []
    for line_index, line in enumerate(story_lines):
        parts = [token for token in tokens(line.get('text', '')) if norm(token)]
        for i, token in enumerate(parts):
            words.append({'w': token, 'line': line_index, 'lineEnd': i == len(parts) - 1})
    if not words:
        sys.exit('story has no spoken words')
    try:
        if opt.get('alignment'):
            source = 'elevenlabs'
            aligned = words_from_eleven(read_json(project_path(proj, opt['alignment'])), words)
        elif opt.get('srt'):
            source = 'srt'
            aligned = words_from_srt(project_path(proj, opt['srt']), words)
        else:
            source = 'energy'
            aligned, segments, anchors = align_by_energy(words, voice)
            print(f'speech segments: {len(segments)}, anchored pauses: {anchors}/{len(segments) - 1}')
        for word in aligned:
            word['start'] /= speed
            word['end'] /= speed
        validate_bounds(aligned, total, 'word', tolerance=.08)
        by_line = [[] for _ in story_lines]
        for word, timed in zip(words, aligned):
            word.update(start=timed['start'], end=min(timed['end'], total))
            by_line[word['line']].append(word)
        out = []
        for line, group in zip(story_lines, by_line):
            out.append({'text': line.get('text', ''),
                        'start': group[0]['start'] if group else None,
                        'end': max(w['end'] for w in group) if group else None})
        fill_silent_lines(out, total)
        validate_bounds(out, total, 'line')
    except (ValueError, KeyError, TypeError) as error:
        sys.exit(f'Alignment rejected: {error}. Check that timestamps and script belong to this recording.')
    save_timing(proj, out, source, total, words=words, audio=apath)
    if source in ('srt', 'energy'):
        print('Approximate timing. Review every cue against the actual recording before final export.')

# ------------------------------------------------------------------ SFX library + mixer
def sfx_dirs(proj):
    return [os.path.join(proj, 'sfx'), os.path.join(SKILL, 'assets', 'sfx')]

def find_sfx(name, proj):
    for d in sfx_dirs(proj):
        if not os.path.isdir(d): continue
        files = sorted(f for f in os.listdir(d) if re.match(rf'^{re.escape(name)}(_\d+)?\.(wav|mp3|ogg|m4a|flac|aiff?)$', f, re.I))
        if files: return [os.path.join(d, f) for f in files]
    return []

def aligned_voice(proj, timing):
    entry = timing.get('audio')
    if not entry:
        return None
    voice = project_path(proj, entry['path'])
    if not os.path.isfile(voice) or digest(voice) != entry['sha256']:
        sys.exit('Aligned voice-over was moved or changed. Run bs.py align again on the intended voice-over.')
    return voice

def cmd_mix(proj, opt):
    np = need_numpy(); B = opt.get('preview-build') or os.path.join(proj, 'build')
    ev_path = os.path.join(B, 'events.json'); rj = os.path.join(B, 'render.json'); inf = os.path.join(B, 'info.json')
    if not os.path.exists(ev_path): sys.exit('build/events.json missing — run: node scripts/render.mjs check <project>')
    events = read_json(ev_path)
    render_path = rj if os.path.exists(rj) else inf
    render = read_json(render_path)
    dur = render['frames'] / render['fps'] if 'frames' in render else render['duration']
    timing_path = os.path.join(proj, 'build', 'timing.json')
    timing = read_json(timing_path) if os.path.exists(timing_path) else {}
    n = int(math.ceil(dur * SR)) + SR // 2; mix = np.zeros(n, dtype=np.float32)
    db = lambda x: 10 ** (float(x) / 20)
    vo = None
    vo_path = None
    if not opt.get('no-vo'):
        vo_path = project_path(proj, opt['vo']) if opt.get('vo') else aligned_voice(proj, timing) or find_voice(proj)
    if vo_path:
        vo = ffmpeg_decode(vo_path) * db(opt.get('vo-db', 0)); vo = vo[:n]; mix[:len(vo)] += vo
        print(f'VO: {os.path.relpath(vo_path, proj)} ({len(vo) / SR:.2f}s)')
    cache = {}; rnd = random.Random(7); missing = set(); placed = 0
    if not opt.get('no-sfx'):
        for e in events:
            files = cache.get(e['sfx'])
            if files is None:
                paths = find_sfx(e['sfx'], proj); files = [ffmpeg_decode(p) for p in paths]; cache[e['sfx']] = files
            if not files: missing.add(e['sfx']); continue
            x = files[rnd.randrange(len(files))]
            if len(files) == 1 and e['sfx'] in ('clap', 'pop_small', 'blip', 'tick'):  # light pitch variation for repeats
                r = rnd.uniform(.93, 1.07); x = np.interp(np.arange(0, len(x), r), np.arange(len(x)), x).astype(np.float32)
            i = int(e['t'] * SR)
            g = float(e.get('gain', 1)) * db(opt.get('sfx-db', -4)) * (0.55 if vo is not None else 0.8)
            if i >= n or i + len(x) <= 0:
                continue
            if i < 0:
                x = x[-i:]
                i = 0
            seg = x[:max(0, n - i)] * g; mix[i:i + len(seg)] += seg; placed += 1
    print(f'SFX: {placed} placed' + (f'; no file for: {", ".join(sorted(missing))}' if missing else ''))
    mpath = opt.get('music') or (os.path.join(proj, 'audio', 'music.mp3') if os.path.exists(os.path.join(proj, 'audio', 'music.mp3')) else None)
    if mpath and not os.path.isabs(mpath) and not os.path.exists(mpath): mpath = os.path.join(proj, mpath)
    if mpath and os.path.exists(mpath):
        m = ffmpeg_decode(mpath)
        if not len(m):
            sys.exit('music file has no decoded audio')
        reps = int(math.ceil(n / len(m))); m = np.tile(m, reps)[:n] * db(opt.get('music-db', -23))
        if vo is not None:  # sidechain duck
            v = np.abs(np.pad(vo, (0, max(0, n - len(vo)))))[:n]
            hop = 441; e = np.array([v[i:i + hop].mean() for i in range(0, n, hop)])
            reference = np.percentile(e[:max(1, math.ceil(len(vo) / hop))], 85)
            on = (e > max(.0005, reference * .2)).astype(float)
            sm = np.zeros_like(on); a = 0
            for i, val in enumerate(on): a = a + (val - a) * (.5 if val > a else .06); sm[i] = a
            env = np.repeat(sm, hop)[:n]; m *= (1 - .55 * env)
        end = min(n, math.ceil(dur * SR))
        fade = min(end, SR)
        m[end - fade:end] *= np.linspace(1, 0, fade)
        mix += m
        print(f'music: {os.path.relpath(mpath, proj)}')
    # soft limiter
    peak = np.max(np.abs(mix)) + 1e-9
    if peak > .98: mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    raw = os.path.join(B, 'mix_raw.wav'); write_wav(raw, mix[:math.ceil(dur * SR)])
    out = os.path.join(B, 'mix.wav')
    temporary = os.path.join(B, 'mix.tmp.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11', '-ar', str(SR), temporary], check=True)
    os.replace(temporary, out)
    metadata = {'audio_sha256': digest(vo_path) if vo_path else None,
                'timing_sha256': digest(timing_path) if timing else None,
                'render_sha256': digest(render_path), 'mix_sha256': digest(out)}
    with open(os.path.join(B, 'mix.json'), 'w', encoding='utf-8') as f:
        json.dump(metadata, f, indent=1)
    print(f'mix: build/mix.wav ({dur:.2f}s, normalized to -14 LUFS)')

def check_final_inputs(proj, render, render_path, mix_path):
    build = Path(proj) / 'build'
    timing_path = build / 'timing.json'
    if not timing_path.is_file():
        sys.exit('Final export requires timing from the real narration. Run bs.py align.')
    timing = read_json(timing_path)
    voice = aligned_voice(proj, timing)
    if not voice or timing.get('source') not in ('elevenlabs', 'srt', 'energy'):
        sys.exit('Final export requires timing from the real narration. Run bs.py align.')
    if render.get('story_sha256') != digest(Path(proj) / 'story.json') or render.get('timing_sha256') != digest(timing_path):
        sys.exit('Final frames are out of date. Run render.mjs check and render the current story and timing.')
    lines = lines_of(load_story(proj))
    if [line.get('text', '') for line in lines] != [line.get('text', '') for line in timing.get('lines', [])]:
        sys.exit('The approved story text and timing differ. Run bs.py align.')
    try:
        validate_bounds(timing['lines'], timing['total'], 'line')
    except (TypeError, ValueError) as error:
        sys.exit(f'Final timing is invalid: {error}')
    if render['frames'] / render['fps'] + .001 < timing['total']:
        sys.exit('Final frame sequence is shorter than the narration.')
    if mix_path is None:
        return voice
    mix_meta = build / 'mix.json'
    expected = {'audio_sha256': timing['audio']['sha256'], 'timing_sha256': digest(timing_path),
                'render_sha256': digest(render_path), 'mix_sha256': digest(mix_path) if os.path.isfile(mix_path) else None}
    if not expected['mix_sha256'] or not mix_meta.is_file() or read_json(mix_meta) != expected:
        sys.exit('Final audio mix is missing or out of date. Run bs.py mix with the aligned narration.')

def probe_stream(path, selector, fields):
    command = ['ffprobe', '-v', 'error', '-select_streams', selector,
               '-show_entries', 'stream=' + fields, '-of', 'json', str(path)]
    streams = json.loads(subprocess.check_output(command))['streams']
    if not streams:
        sys.exit(f'{path} is missing the expected {selector} stream')
    return streams[0]


def cmd_encode(proj, opt):
    B = os.path.join(proj, 'build')
    render_path = os.path.join(B, 'render.json')
    rj = read_json(render_path)
    frames = Path(B) / 'frames'
    extension = 'png' if (frames / '00000.png').exists() else 'jpg'
    missing = next((i for i in range(rj['frames']) if not (frames / f'{i:05d}.{extension}').is_file()), None)
    if missing is not None:
        sys.exit(f'frame {missing} is missing — run render.mjs frames again first')
    if (frames / f'{rj["frames"]:05d}.{extension}').exists():
        sys.exit('Frame directory contains a longer sequence than the render manifest')
    st = load_story(proj); title = re.sub(r'[^\w-]+', '_', st.get('title', 'short')).strip('_').lower() or 'short'
    out = Path(opt.get('out') or os.path.join(proj, 'out', f'{title}.mp4'))
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-framerate', str(rj['fps']), '-i', str(frames / f'%05d.{extension}')]
    mix = os.path.join(B, 'mix.wav')
    audio = mix if os.path.isfile(mix) and not opt.get('no-audio') else None
    if opt.get('final'):
        from review import require_review
        require_review(proj, rj)
        if opt.get('no-audio'):
            sys.exit('--final requires the aligned voice track')
        if opt.get('mixed-audio'):
            check_final_inputs(proj, rj, render_path, mix)
            audio = mix
        else:
            audio = check_final_inputs(proj, rj, render_path, None)
    if audio:
        cmd += ['-i', str(audio), '-map', '0:v:0', '-map', '1:a:0']
        codec = probe_stream(audio, 'a:0', 'codec_name')['codec_name']
        # Preserve encoded speech packets where MP4 supports the codec.
        # MP3 packet copy can lose its gapless end trim in MP4. Preserve its
        # decoded duration with ALAC, also used for PCM/FLAC sources.
        if codec in {'aac', 'alac'}:
            cmd += ['-c:a', 'copy']
        else:
            cmd += ['-c:a', 'alac', '-sample_fmt', 's32p']
    cmd += ['-c:v', 'libx264', '-threads', '4', '-preset', opt.get('preset', 'medium'),
            '-crf', str(opt.get('crf', 15)), '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    temporary = out.with_name(f'.{out.stem}.tmp.mp4')
    try:
        subprocess.run(cmd + [str(temporary)], check=True)
        stream = probe_stream(temporary, 'v:0', 'width,height,nb_frames')
        if (stream['width'], stream['height'], int(stream['nb_frames'])) != (rj['width'], rj['height'], rj['frames']):
            sys.exit('Encoded dimensions or frame count differ from the render manifest.')
        os.replace(temporary, out)
    finally:
        temporary.unlink(missing_ok=True)
    print(f'video: {out}  ({rj["width"]}x{rj["height"]} @ {rj["fps"]}fps, {rj["duration"]:.2f}s, audio: {"yes" if audio else "no"})')

def main():
    if len(sys.argv) < 2: print(__doc__); return
    cmd = sys.argv[1]; pos, opt = args_of(sys.argv[2:])
    if cmd == 'sfx-pack':
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sfx_synth
        sfx_synth.build(opt.get('out') or os.path.join(SKILL, 'assets', 'sfx')); return
    if not pos: print(__doc__); return
    proj = os.path.abspath(pos[0])
    {'init': lambda: cmd_init(proj), 'script': lambda: cmd_script(proj), 'estimate': lambda: cmd_estimate(proj, opt), 'align': lambda: cmd_align(proj, opt),
     'mix': lambda: cmd_mix(proj, opt), 'encode': lambda: cmd_encode(proj, opt)}.get(cmd, lambda: print(__doc__))()

if __name__ == '__main__': main()
