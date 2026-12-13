"""Slice the four finished drawings, with one shared pixel scale."""
from pathlib import Path
from PIL import Image

SOURCE = Path("art/raw/warrior-v6/walk-source.png")
OUTPUT = Path("art/final/warrior-v6")
source = Image.open(SOURCE)
assert source.mode == "RGBA" and source.size == (1536, 1024)

# Anchors measured on the original drawings: belt center and planted sole.
anchors = [(406, 485), (1142, 489), (406, 998), (1142, 996)]
atlas = Image.new("RGBA", (1408, 512))
for index, (x, y) in enumerate(anchors):
    sprite = source.crop((x - 176, y - 460, x + 176, y + 52))
    assert sprite.size == (352, 512)
    alpha = sprite.getchannel("A")
    assert alpha.point(lambda value: 255 if value >= 128 else 0).getbbox() is not None
    assert all(alpha.getpixel(p) < 32 for p in [(0, 0), (351, 0), (0, 511), (351, 511)])
    atlas.paste(sprite, (352 * index, 0))
atlas.save(OUTPUT / "warrior.png")
