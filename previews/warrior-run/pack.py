"""Place run poses at a common belt and floor, and preserve generated alpha."""
from pathlib import Path
from PIL import Image

sources = Path("art/raw/warrior-v7")
width, height = 424, 512
root_x, floor_y = 212, 460
atlas = Image.new("RGBA", (width * 4, height * 2))
# Per cell: belt x/y and target belt height above the floor.
# The short flight poses sit a little higher than the support poses.
keys = [
    ("run-right-support.png", (0,0,443,443), (255,251), 177, 1.10, 1.10),
    ("run-right-support.png", (443,0,887,443), (695,251), 174, 1.10, 1.10),
    ("run-right-support.png", (887,0,1330,443), (1138,248), 171, 1.10, 1.10),
    ("run-right-support.png", (1330,0,1774,443), (1583,245), 175, 1.10, 1.10),
    ("run-left-support.png", (4,0,547,724), (320,390), 181, .72, .65),
    ("run-left-support.png", (547,0,1090,724), (858,388), 180, .72, .65),
    ("run-left-support.png", (1090,0,1633,724), (1401,387), 179, .72, .65),
    ("run-left-support.png", (1633,0,2172,724), (1940,388), 181, .72, .65),
]
images = {name: Image.open(sources / name) for name, *_ in keys}
for index, (filename, box, pivot, above_floor, scale_x, scale_y) in enumerate(keys):
    cell = images[filename].crop(box)
    px, py = pivot[0] - box[0], pivot[1] - box[1]
    x0 = px - root_x / scale_x
    y0 = py - (floor_y - above_floor) / scale_y
    sprite = cell.transform(
        (width, height), Image.Transform.AFFINE,
        (1 / scale_x, 0, x0, 0, 1 / scale_y, y0),
        Image.Resampling.BICUBIC,
    )
    core = sprite.getchannel("A").point(lambda alpha: 255 if alpha >= 128 else 0).getbbox()
    assert core is not None and core[0] > 0 and core[2] < width and core[1] > 0 and core[3] < height
    atlas.paste(sprite, ((index % 4) * width, (index // 4) * height))
atlas.save("art/final/warrior-v7/run.png")
