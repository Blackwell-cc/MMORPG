"""Prepare inventory sprites and separately cut rig attachments from approved art."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageChops

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[4]
sys.path.insert(0,str(HERE.parent))
from pack import objects, fitted

ROLES=["warrior","mage","archer","assassin","cleric"]
PUBLIC=ROOT/"packages/client/public/art/plum-ridge"


def cut(piece, points, angle=0):
    mask=Image.new("L",piece.size)
    ImageDraw.Draw(mask).polygon([(round(x*piece.width),round(y*piece.height)) for x,y in points],fill=255)
    part=piece.copy()
    part.putalpha(ImageChops.multiply(mask,piece.getchannel("A")))
    part=part.crop(part.getbbox())
    if angle:
        part=part.rotate(angle,Image.Resampling.BICUBIC,expand=True)
        part=part.crop(part.getbbox())
    return part


def rectangle(x0,y0,x1,y1):
    return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]


def pack_components(role, slot, piece, regions):
    atlas=Image.new("RGBA",(512,512))
    for index,(label,points,angle) in enumerate(regions):
        component=cut(piece,points,angle)
        component.save(HERE/"components"/f"pr-{role}-{slot}-{label}.png")
        # Normalize into a known source rectangle; artist-authored logical draw sizes
        # in plum-fit.ts restore proportions and bind each part to its own joint.
        atlas.alpha_composite(component.resize((252,252),Image.Resampling.LANCZOS),
                              ((index%2)*256+2,(index//2)*256+2))
    atlas.save(PUBLIC/"worn"/f"pr-{role}-{slot}.png")


def build():
    (PUBLIC/"worn").mkdir(parents=True,exist_ok=True)
    (PUBLIC/"items").mkdir(exist_ok=True)
    (HERE/"components").mkdir(exist_ok=True)
    clothing=objects(Image.open(HERE/"sources/clothing.png").convert("RGBA"),3,5)
    hands=objects(Image.open(HERE/"sources/hands.png").convert("RGBA"),2,5)
    preview=Image.new("RGB",(1280,1280),"#e8ebdf")
    for index,role in enumerate(ROLES):
        pieces=clothing[3*index:3*index+3]+hands[2*index:2*index+2]
        for slot,im in enumerate(pieces):
            factor=228/max(im.size)
            icon=fitted(im,factor,256,(256+round(im.height*factor))//2)
            icon.save(PUBLIC/"items"/f"pr-{role}-{slot}.png")
            preview.paste(icon,(slot*256,index*256),icon)
        body=pieces[1]
        # Trace the central garment separately from the diagonally hanging sleeves.
        # The lower flaps and waist ornament stay with the top, never the pants.
        torso=[(.29,.01),(.71,.01),(.76,.15),(.66,.38),(.69,.49),(.84,.66),(.92,.99),(.08,.99),(.16,.66),(.31,.49),(.34,.38),(.24,.15)]
        upper=[(0,.07),(.30,.01),(.38,.14),(.34,.35),(.22,.50),(.02,.44)]
        lower=[(.01,.36),(.26,.27),(.34,.40),(.29,.65),(.18,.81),(0,.66)]
        pad=[(.04,.05),(.32,.02),(.41,.14),(.35,.30),(.18,.39),(0,.30)]
        if role in ("mage","cleric"):
            # Oversized cuffs rise to the elbow then narrow at the wrist.
            lower=[(.03,.26),(.28,.27),(.32,.48),(.24,.70),(.12,.82),(0,.67)]
        pack_components(role,1,body,[("torso",torso,0),("upper-sleeve",upper,125),
                                    ("forearm",lower,110),("shoulder",pad,0)])
        legs=pieces[2]
        pack_components(role,2,legs,[("waist",rectangle(.06,.0,.94,.22),0),
                                    ("thigh",[(0,.19),(.48,.19),(.52,.51),(.43,.59),(.03,.59)],0),
                                    ("shin",[(0,.49),(.5,.46),(.5,.82),(.01,.86)],0),
                                    ("boot",rectangle(.0,.77,.51,1),0)])
    preview.save(HERE/"items-review.jpg",quality=95)


if __name__=="__main__":
    build()
