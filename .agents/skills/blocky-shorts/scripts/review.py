#!/usr/bin/env python3
"""Require verifiable current preview evidence and an explicit visual review before final encoding.
Not an automatic aesthetic classifier; reviewer must inspect the actual images and motion.
  review.py inspect PROJECT
  review.py approve PROJECT --notes 'Specific findings after examining all evidence'
"""
import argparse, hashlib, json, sys
from pathlib import Path
from PIL import Image, ImageStat

SKILL=Path(__file__).resolve().parent.parent
KEYS=('story_sha256','timing_sha256','engine_sha256','driver_sha256','backend','gpu')
def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest() if Path(p).is_file() else None
def read(p):
    return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def treehash(root, extensions=None):
    files=sorted(p for p in root.rglob('*') if p.is_file() and (extensions is None or p.suffix in extensions))
    return hashlib.sha256(json.dumps([sha(p) for p in files],separators=(',',':')).encode()).hexdigest()
def signature(proj):
    return dict(story_sha256=sha(proj/'story.json'),timing_sha256=sha(proj/'build/timing.json'),engine_sha256=treehash(SKILL/'engine'),driver_sha256=treehash(SKILL/'scripts',{'.mjs','.py','.cpp','.c'}))
def evidence(proj):
    p=Path(proj);b=p/'build';v=b/'preview'; current=signature(p)
    pre=read(b/'preview-evidence.json');mot=read(b/'motion-evidence.json')
    if any(pre.get(k)!=value or mot.get(k)!=value for k,value in current.items()): raise ValueError('Story, timing or engine changed since preview. Regenerate the evidence.')
    if pre.get('backend') not in ('quality','webgl') or any(pre.get(k)!=mot.get(k) for k in ('backend','gpu')): raise ValueError('Use the same production backend and GPU flag for both previews.')
    if pre.get('scale',0)<.25 or mot.get('scale',0)<.25 or mot.get('fps',0)<12 or mot.get('duration',0)<.65: raise ValueError('Use at least quarter-scale previews and >=12 fps motion of >=0.65s.')
    if sha(v/pre['sheet'])!=pre['sheet_sha256'] or sha(v/'motion.mp4')!=mot['file_sha256']: raise ValueError('Preview evidence is missing or changed.')
    for shot in pre['shots']:
        samples=[x for x in pre['samples'] if shot['start']-1e-6<=x['time']<shot['end']]
        if len({x['time'] for x in samples})<2 and shot['end']-shot['start']>.1: raise ValueError(f"Need at least two distinct samples in shot {shot['start']:.2f}s.")
        if not samples: raise ValueError('A shot has no preview.')
    metrics=[]
    for item in pre['samples']:
        f=v/item['file']
        if sha(f)!=item['sha256']: raise ValueError(f'Preview changed: {f.name}')
        with Image.open(f) as im:
            if im.width<500 or im.height<900: raise ValueError(f'Preview too small: {f.name}')
            lum=im.convert('L');std=ImageStat.Stat(lum).stddev[0];metrics.append({'time':item['time'],'luminance_stddev':round(std,2)})
            if std<2: raise ValueError(f'Nearly uniform frame at {item["time"]}: possible blank render.')
    return pre,mot,metrics

def require_review(project, render):
    p=Path(project);b=p/'build'
    try:
        pre,mot,_=evidence(p); rev=read(b/'visual-review.json')
        for k in KEYS:
            if rev.get(k)!=pre.get(k) or pre.get(k)!=render.get(k):raise ValueError('Review does not match the final render.')
        if rev.get('preview_sha256')!=sha(b/'preview-evidence.json') or rev.get('motion_sha256')!=sha(b/'motion-evidence.json'):raise ValueError('Preview changed after review.')
        if rev.get('approved') is not True or len(rev.get('notes','').strip())<30:raise ValueError('Review has no explicit approval or findings.')
    except (OSError,ValueError,KeyError,TypeError) as e:
        raise SystemExit(f'Visual quality gate: {e}. Run review.py inspect and approve only after inspecting the actual frames and motion.')

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('command',choices=['inspect','approve']);ap.add_argument('project',type=Path);ap.add_argument('--notes',default='');a=ap.parse_args()
    try:pre,mot,metrics=evidence(a.project)
    except (ValueError,OSError,KeyError,TypeError) as e:sys.exit(str(e))
    print(json.dumps({'backend':pre['backend'],'samples':metrics,'motion_duration':mot['duration'],'status':'evidence verified; artistic review is manual'},indent=2))
    if a.command=='approve':
        if len(a.notes.strip())<30:sys.exit('Record specific actual observations covering framing, character, lighting, motion and materials.')
        b=a.project/'build';rev={k:pre.get(k) for k in KEYS};rev.update(approved=True,notes=a.notes,preview_sha256=sha(b/'preview-evidence.json'),motion_sha256=sha(b/'motion-evidence.json'))
        (b/'visual-review.json').write_text(json.dumps(rev,indent=2),encoding='utf-8');print('Review recorded. Approval is a reviewer assertion, not an automatic aesthetic score.')
if __name__=='__main__':main()
