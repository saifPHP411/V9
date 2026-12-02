"""Make a contact sheet from already rendered preview frames (no duplicate render)."""
import sys,json,math
from pathlib import Path
from PIL import Image,ImageDraw
folder=Path(sys.argv[1]); dest=Path(sys.argv[2]); cols=int(sys.argv[3]); w=int(sys.argv[4]); samples=json.loads(sys.argv[5]); cols=min(cols,len(samples)); h=round(w*16/9); pad=4
out=Image.new('RGB',(cols*(w+pad),math.ceil(len(samples)/cols)*(h+pad)), '#20232a'); d=ImageDraw.Draw(out)
for i,s in enumerate(samples):
    x=(i%cols)*(w+pad);y=(i//cols)*(h+pad)
    with Image.open(folder/s['file']) as im:out.paste(im.convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y))
    d.rectangle((x,y,x+65,y+19), fill='#171b22');d.text((x+5,y+3),f'{s["time"]:.2f}s',fill='#fff1b0')
out.save(dest,quality=92)
