#!/usr/bin/env python3
"""Preview a shot-level visual patch, then optionally commit that reviewed revision."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('project',type=Path)
parser.add_argument('shot',type=int,help='One-based shot number')
parser.add_argument('patch',type=Path,help='JSON with replacement shot fields')
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--backend',choices=['cpu','cpu-lit','webgl'])
parser.add_argument('--fps',type=int,default=20)
parser.add_argument('--scale',type=float,default=.5)
parser.add_argument('--apply',action='store_true',help='Commit the patch only after its preview succeeds')
args=parser.parse_args()
project=args.project.resolve()
source=project/'story.json'
original=source.read_bytes()
story=json.loads(original)
patch=json.loads(args.patch.read_bytes())
visual={'mood','camera','props','cast','extras','fx','set','setOpts','in','out'}
if not isinstance(patch,dict) or not patch or set(patch)-visual:
    parser.error('Use a JSON object with visual shot fields only.')
if not 1<=args.shot<=len(story['shots']):
    parser.error('Shot number is outside the story.')
if args.shot==1 and story.get('opening'):
    selected=story['openings'][story['opening']]
    selected.update(patch)
else:
    story['shots'][args.shot-1].update(patch)
timing=project/'build/timing.json'
build=project/'build'
build.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='revision-',dir=build) as temp:
    trial=Path(temp)
    (trial/'build').mkdir()
    if timing.exists():
        data=json.loads(timing.read_bytes())
        if data.get('audio'):
            data['audio']['path']=str((project/data['audio']['path']).resolve())
        (trial/'build/timing.json').write_text(json.dumps(data))
    for name in ('audio','sfx'):
        if (project/name).is_dir():
            (trial/name).symlink_to(project/name,target_is_directory=True)
    revised=(json.dumps(story,indent=2,ensure_ascii=False)+'\n').encode()
    (trial/'story.json').write_bytes(revised)
    command=['node',str(Path(__file__).with_name('render.mjs')),'motion',str(trial),'--shot',str(args.shot),
             '--fps',str(args.fps),'--scale',str(args.scale),'--out',str(args.out.resolve()),'--strict']
    if args.backend:
        command.extend(['--backend',args.backend])
    subprocess.run(command,check=True)
    if args.apply:
        if source.read_bytes()!=original:
            raise SystemExit('The source story changed during review. Re-run on the current version.')
        backup=build/('story-before-'+hashlib.sha256(original).hexdigest()[:16]+'.json')
        backup.write_bytes(original)
        os.replace(trial/'story.json',source)
        print('Updated shot',args.shot,'; previous story:',backup)
