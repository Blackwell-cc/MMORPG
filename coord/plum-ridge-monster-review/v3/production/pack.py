"""Pack the reviewed Image Gen poses without using cell boundaries to clip silhouettes."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
PUBLIC = ROOT / "packages/client/public/art/plum-ridge"
KEYS = ["pr-seed", "pr-marten", "pr-moth", "pr-snail", "pr-jackal", "pr-stump"]
POOLS = ["material", "trade", "collectible", "treasure"]
ACTIONS = ["idle", "move-a", "move-b", "windup", "contact"]
CELL = 512


def objects(image, cols, rows):
    """Extract alpha components by center; no artificial cuts at the slot edges."""
    alpha = image.getchannel("A")
    small = alpha.resize((image.width // 2, image.height // 2), Image.Resampling.NEAREST)
    small = small.point(lambda value: 1 if value > 30 else 0).filter(ImageFilter.MaxFilter(3))
    slots = [Image.new("L", small.size) for _ in range(cols * rows)]
    while bounds := small.getbbox():
        x0, y0, x1, _ = bounds
        x = x0 + small.crop((x0, y0, x1, y0 + 1)).tobytes().index(1)
        ImageDraw.floodfill(small, (x, y0), 2)
        component = small.point(lambda value: 255 if value == 2 else 0)
        if component.histogram()[255] > 30:
            left, top, right, bottom = component.getbbox()
            column = min(cols - 1, int((left + right) * cols / (2 * small.width)))
            row = min(rows - 1, int((top + bottom) * rows / (2 * small.height)))
            slots[row * cols + column] = ImageChops.lighter(slots[row * cols + column], component)
        small = small.point(lambda value: 0 if value == 2 else value)
    results = []
    for slot in slots:
        mask = slot.resize(image.size, Image.Resampling.NEAREST).filter(ImageFilter.MaxFilter(3))
        piece = image.copy()
        piece.putalpha(ImageChops.multiply(alpha, mask))
        box = piece.getbbox()
        if not box:
            raise ValueError("Missing expected object")
        results.append(piece.crop(box))
    return results


def fitted(piece, factor, canvas_size, baseline):
    size = tuple(max(1, round(n * factor)) for n in piece.size)
    result = Image.new("RGBA", (canvas_size, canvas_size))
    result.alpha_composite(piece.resize(size, Image.Resampling.LANCZOS),
                           ((canvas_size - size[0]) // 2, baseline - size[1]))
    return result


def normalized_poses(key, poses):
    master = Image.open(PUBLIC / "monsters" / f"{key}.png").convert("RGBA")
    pose_factor = min(440 / max(p.width for p in poses), 415 / max(p.height for p in poses))
    average_height = sum(p.height for p in poses[:2]) / 2 * pose_factor
    # Two generated walk poses establish the sheet's physical scale. The approved idle
    # is a separate image, so match its height once. Never resize the individual poses
    # to identical bounds: a crouch or wing stroke must actually change height.
    master_factor = min(440 / master.width, average_height / master.height)
    frames = [fitted(master, master_factor, CELL, 470)]
    for index, pose in enumerate(poses):
        baseline = 450 if key == "pr-seed" and index == 3 else 470
        frames.append(fitted(pose, pose_factor, CELL, baseline))
    return frames


def build():
    (PUBLIC / "items").mkdir(parents=True, exist_ok=True)
    (HERE / "frames").mkdir(exist_ok=True)
    pose_sheets = ["seed-marten.png", "moth-snail.png", "jackal-stump.png"]
    review = Image.new("RGB", (1300, 6 * 250), "#e9ecdf")
    for pair_index, name in enumerate(pose_sheets):
        poses = objects(Image.open(HERE / "sources" / name).convert("RGBA"), 4, 2)
        for row in range(2):
            species = pair_index * 2 + row
            key = KEYS[species]
            frames = normalized_poses(key, poses[row * 4 : row * 4 + 4])
            atlas = Image.new("RGBA", (CELL * 5, CELL))
            for phase, image in enumerate(frames):
                image.save(HERE / "frames" / f"{key}-{ACTIONS[phase]}.png")
                atlas.alpha_composite(image, (phase * CELL, 0))
                thumb = image.resize((240, 240), Image.Resampling.LANCZOS)
                review.paste(thumb, (phase * 260 + 10, species * 250 + 5), thumb)
            atlas.save(PUBLIC / "monsters" / f"{key}-motion.png")
    review.save(HERE / "motion-review.jpg", quality=94)

    loot = objects(Image.open(HERE / "sources" / "loot.png").convert("RGBA"), 4, 6)
    board = Image.new("RGB", (1040, 1560), "#e9ecdf")
    for index, item in enumerate(loot):
        key = KEYS[index // 4] + "-" + POOLS[index % 4]
        factor = 216 / max(item.size)
        icon = fitted(item, factor, 256, (256 + round(item.height * factor)) // 2)
        icon.save(PUBLIC / "items" / f"{key}.png")
        board.paste(icon, ((index % 4) * 260 + 2, (index // 4) * 260 + 2), icon)
    board.save(HERE / "loot-review.jpg", quality=94)
    rare = Image.open(HERE / "sources" / "rare.png").convert("RGBA")
    rare = rare.crop(rare.getbbox())
    factor = 216 / max(rare.size)
    icon = fitted(rare, factor, 256, (256 + round(rare.height * factor)) // 2)
    icon.save(PUBLIC / "items" / "pr-nine-season-pendant.png")


if __name__ == "__main__":
    build()
