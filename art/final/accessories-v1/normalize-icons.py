"""Slice the ImageGen atlases into 256 px game icons; verify alpha and build a contact sheet."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
EXISTING_ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT
CATALOG = json.loads((ROOT / 'data/Item/accessories-v1/catalog.json').read_text(encoding='utf-8'))
OUT = HERE / 'icons'
OUT.mkdir(exist_ok=True)


def normalize(image, generated):
    image = image.convert('RGBA')
    alpha = image.getchannel('A')
    core = alpha.point(lambda p: 255 if p >= 150 else 0)
    box = core.getbbox()
    if not box:
        raise ValueError('Empty icon')
    if generated and (box[0] == 0 or box[1] == 0 or box[2] == image.width or box[3] == image.height):
        raise ValueError(f'Icon may touch cell boundary: {box}/{image.size}')
    if generated:
        # ImageGen gives genuine alpha but may leave very faint background pixels.
        # Retain the painted shape and antialiased edge, remove distant translucent haze.
        near = core.filter(ImageFilter.MaxFilter(9))
        cleaned = alpha.point(lambda p: 0 if p <= 18 else min(255, round((p-18)*255/224)))
        from PIL import ImageChops
        image.putalpha(ImageChops.multiply(cleaned, near))
    box = image.getchannel('A').getbbox()
    image = image.crop(box)
    image.thumbnail((224, 224), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    canvas.alpha_composite(image, ((256-image.width)//2, (256-image.height)//2))
    return canvas


sources = {}
qa = []
for item in CATALOG['items']:
    if 'sourceArt' in item:
        sheet = item['sourceArt']['sheet']
        if sheet not in sources:
            sources[sheet] = Image.open(HERE / 'source' / f'{sheet}.png').convert('RGBA')
        image = sources[sheet]
        if sheet != 'maple':
            col, row = item['sourceArt']['cell'] % 3, item['sourceArt']['cell'] // 3
            image = image.crop((round(col*image.width/3), round(row*image.height/2),
                                round((col+1)*image.width/3), round((row+1)*image.height/2)))
        image = normalize(image, True)
    else:
        original = Image.open(EXISTING_ROOT / item['existingArt'])
        image = normalize(original, False)
    path = OUT / item['icon']
    image.save(path, optimize=True)
    alpha = image.getchannel('A')
    assert image.size == (256, 256) and alpha.getextrema()[0] == 0 and alpha.getextrema()[1] >= 245, item['id']
    assert all(alpha.getpixel(p) == 0 for p in [(0,0),(255,0),(0,255),(255,255)])
    bbox = alpha.getbbox()
    assert max(bbox[2]-bbox[0], bbox[3]-bbox[1]) <= 224
    qa.append({'id':item['id'],'size':[256,256],'alphaBounds':list(bbox),'bytes':path.stat().st_size})

# Review at both normal inventory size and a larger inspection size.
font_path = Path('C:/Windows/Fonts/LeelawUI.ttf')
if not font_path.exists():
    font_path = Path('C:/Windows/Fonts/tahoma.ttf')
font = ImageFont.truetype(str(font_path), 19)
small = ImageFont.truetype(str(font_path), 15)
title = ImageFont.truetype(str(font_path), 30)
cols, cell_w, cell_h = 5, 246, 177
rows = (len(CATALOG['items'])+cols-1)//cols
sheet = Image.new('RGB', (cols*cell_w+32, rows*cell_h+83), '#102521')
d = ImageDraw.Draw(sheet)
d.text((20,15),'UPCLASS ONLINE  |  เครื่องประดับ 31 ชิ้น', font=title, fill='#f6dcaa')
d.text((20,52),'26 แมพ  ·  ไอคอน 256 px  ·  ตัวอย่างขนาด 40 px ทางขวา', font=small, fill='#b4d1c7')
for idx,item in enumerate(CATALOG['items']):
    x = 16+(idx%cols)*cell_w
    y = 70+(idx//cols)*cell_h
    d.rounded_rectangle((x+4,y+4,x+cell_w-5,y+cell_h-5), radius=9, fill='#1c3530', outline='#48665a')
    icon = Image.open(OUT/item['icon']).convert('RGBA')
    large = icon.resize((112,112),Image.Resampling.LANCZOS)
    sheet.paste(large,(x+58,y+8),large)
    d.rounded_rectangle((x+190,y+45,x+234,y+89),radius=4,fill='#132923',outline='#a68a50')
    tiny = icon.resize((40,40),Image.Resampling.LANCZOS)
    sheet.paste(tiny,(x+192,y+47),tiny)
    d.text((x+cell_w/2,y+119),item['name'],font=font,fill='#fff1cc',anchor='mt')
    d.text((x+cell_w/2,y+145),f"Lv.{item['level']}  |  {CATALOG['maps'][item['mapId']]}",font=small,fill='#badacf',anchor='mt')
sheet.save(HERE/'catalog-preview.png',optimize=True)
(HERE/'asset-check.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Normalized and verified {len(qa)} transparent 256 px icons.')
