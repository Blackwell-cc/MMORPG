"""Deterministic slicing/scaling only. Preserve source drawings and continuous alpha."""
from pathlib import Path
from PIL import Image
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art/final/warrior-preview"
OUT.mkdir(parents=True, exist_ok=True)
records = {}
for action in ["walk", "attack"]:
    version = "v3" if action == "walk" else "v2"
    source = ROOT / f"art/raw/characters/warrior/motion-v1/{action}-source-{version}.png"
    sheet = Image.open(source).convert("RGBA")
    columns, rows = (4, 1) if action == "walk" else (2, 2)
    assert sheet.width % columns == 0 and sheet.height % rows == 0
    cw, ch = sheet.width // columns, sheet.height // rows
    if action == "walk":
        heights = []
        for i in range(4):
            b = sheet.crop((i*cw, 0, (i+1)*cw, ch)).getchannel("A").point(lambda a:255 if a>=96 else 0).getbbox()
            heights.append(b[3]-b[1])
        factor = 226 / max(heights)
    else:
        factor = .47
    atlas = Image.new("RGBA", (768, 512))
    frames = []
    for i in range(4):
        x, y = (i % columns) * cw, (i // columns) * ch
        cell = sheet.crop((x, y, x + cw, y + ch))
        # This locates the lowest opaque boot, not a sword-dependent horizontal bbox.
        core = cell.getchannel("A").point(lambda a: 255 if a >= 96 else 0).getbbox()
        assert core and core[2] - core[0] > 150
        ground = core[3]
        resized = cell.resize((round(cw * factor), round(ch * factor)), Image.Resampling.LANCZOS)
        final = Image.new("RGBA", (384, 256))
        offset = (round(192 - cw/2 * factor), round(240 - ground * factor))
        final.alpha_composite(resized, offset)
        final.save(OUT / f"{action}-{i}.png", optimize=True)
        atlas.alpha_composite(final, ((i % 2) * 384, (i // 2) * 256))
        frames.append({"index": i, "source_rect": [x, y, cw, ch], "source_core_bbox": list(core),
                       "source_ground_y": ground, "offset": list(offset), "pivot": [192, 240]})
    atlas.save(OUT / f"{action}.png", optimize=True)
    records[action] = {"source": str(source.relative_to(ROOT)).replace("\\", "/"),
                       "source_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
                       "cell": [384, 256], "columns": 2, "frames": frames,
                       "shared_family_scale": factor, "pivot": [192, 240]}

slime_path = ROOT / "art/raw/enemies/meadow-slime/slime-source-v1.png"
slime = Image.open(slime_path).convert("RGBA")
core = slime.getchannel("A").point(lambda a: 255 if a >= 96 else 0).getbbox()
box = (max(0, core[0]-4), max(0, core[1]-4), min(slime.width, core[2]+4), min(slime.height, core[3]+4))
crop = slime.crop(box)
factor = min(204 / crop.width, 184 / crop.height)
crop = crop.resize((round(crop.width * factor), round(crop.height * factor)), Image.Resampling.LANCZOS)
enemy = Image.new("RGBA", (256, 256))
enemy.alpha_composite(crop, ((256 - crop.width)//2, 236 - crop.height))
enemy.save(OUT / "slime.png", optimize=True)
records["slime"] = {"source": str(slime_path.relative_to(ROOT)).replace("\\", "/"),
                    "source_sha256": hashlib.sha256(slime_path.read_bytes()).hexdigest(),
                    "cell": [256, 256], "pivot": [128, 236], "source_crop": list(box)}
(OUT / "frames.json").write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")
print("Prepared 8 character frames, 2 atlases and 1 slime. Continuous alpha preserved.")
