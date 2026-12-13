from pathlib import Path
from PIL import Image

raw = Path('art/raw/skill-vfx')
final = Path('art/final/skill-vfx')
Image.open(raw/'ground.png').convert('RGB').resize((1440,810),Image.Resampling.LANCZOS).save(final/'ground.jpg',quality=93)
roles = Image.open(raw/'roles.png').convert('RGBA')
atlas = Image.new('RGBA',(1120,1344))
regions = [(57,0,617,608,319,596),(616,0,1176,608,850,596),
           (49,608,609,1254,333,1242),(612,608,1172,1254,857,1242)]
for index,(x,y,right,bottom,center,foot) in enumerate(regions):
    cell = roles.crop((x,y,right,bottom))
    offset_x,offset_y = 250-(center-x),644-(foot-y)
    atlas.paste(cell,((index%2)*560+offset_x,(index//2)*672+offset_y))
atlas.save(final/'roles.png')
