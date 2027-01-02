export const fieldStyle = `
.u-atlas .ua-field #hero{display:flex;justify-content:space-between;align-items:flex-end;position:relative;background:linear-gradient(0deg,#081d20e6,#071b1f14 90%),linear-gradient(90deg,#102d2bbf,transparent),var(--field) center 48%/cover;height:clamp(108px,14vh,150px);border-bottom:1px solid #bf9d5d;padding:14px 22px}
.u-atlas .ua-field #hero small{color:#a3ffdf;text-shadow:1px 1px 3px #000}
.u-atlas .ua-field h2{font-size:31px;line-height:1.24;text-shadow:1px 2px 4px #0008}
.u-atlas .ua-field #hero>.ua-range{padding:4px 13px;color:#f8d797;border:1px solid #debb76;background:#17271ff5;border-radius:30px}
.u-atlas .ua-field #pad{padding:0 21px 20px}
.u-atlas .ua-field .line{gap:13px;margin:17px 0 10px}
.u-atlas .ua-field .line:after{content:"";height:1px;flex:1;background:linear-gradient(90deg,#b3965aab,#b3965a33)}
.u-atlas .ua-field .line h3{flex:none;font-size:17px;color:#f4d292}
.u-atlas .ua-field .line em{order:3;font-style:normal;font-size:13px;color:#afcbbc}
.u-atlas .ua-field #roster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.u-atlas .ua-field #roster button{display:flex;text-align:left;align-items:center;border:1px solid #487069;border-radius:12px;background:#102a2b;gap:11px;padding:7px;position:relative}
.u-atlas .ua-field #roster button[aria-pressed=true]{background:linear-gradient(115deg,#33594b,#21413b);border-color:#ffde94;box-shadow:inset 0 0 0 1px #e5b663,0 1px 8px #f6b36f20}
.u-atlas .ua-field #roster button[aria-pressed=true]:after{content:"";position:absolute;width:8px;height:8px;right:9px;top:10px;transform:rotate(45deg);background:#ffe3a2;box-shadow:0 0 8px #ffda72}
.u-atlas .ua-field .portrait{display:block;flex:none;width:clamp(53px,6.4vh,68px);aspect-ratio:1;border-radius:9px;background-size:300% 200%;background-position:0 0;box-shadow:inset 0 0 0 1px #e8dcaf55}
.u-atlas .ua-field .copy b{font-size:16px;white-space:nowrap}
.u-atlas .ua-field .props{gap:8px;font-size:13px;color:#eef5ea;margin-top:4px}
.u-atlas .ua-field .el{gap:4px;padding:1px 7px 1px 3px;border-radius:14px;font-size:13px;background:#001b2080}
.u-atlas .ua-field .el img{width:18px;height:18px}
.u-atlas .ua-field .water{color:#98dfff}
.u-atlas .ua-field .wind{color:#8effdc}
.u-atlas .ua-field .plant{color:#bcf18b}
.u-atlas .ua-field .earth{color:#ffcc8e}
.u-atlas .ua-field .normal{color:#e4d8fa}
.u-atlas .ua-field #loot{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}
.u-atlas .ua-field #loot button{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;border:1px solid #47675d;background:radial-gradient(#426561,#102529);box-shadow:inset 0 0 4px #061415}
.u-atlas .ua-field #loot button img{width:93%;height:93%;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 2px 2px #0008)}
.u-atlas .ua-field #loot .mapRare{background:radial-gradient(#996329,#382414);border-color:#eabf74}
.u-atlas .ua-field #loot .treasure,.u-atlas .ua-field #loot .equipment{background:radial-gradient(#4d556a,#211f33);border-color:#9f90b1}
.u-atlas .ua-field #loot button[aria-pressed=true]{border:2px solid #ffe4a7;background:radial-gradient(#54716b,#284038);box-shadow:0 0 8px #ffd38342}
.u-atlas .ua-field #loot i{position:absolute;pointer-events:none;font:bold 11px/14px Arial,sans-serif;padding:0 3px}
.u-atlas .ua-field #loot .lv{left:1px;bottom:1px;color:#fff;background:#08101cf5;border-radius:0 5px 0 7px}
.u-atlas .ua-field #loot i.boss{right:0;top:0;color:#ffe3b0;background:#5a2a20f5;border-radius:0 7px 0 6px}
.u-atlas .ua-field #loot h4{grid-column:1/-1;margin:5px 0 0;font-size:13.5px}
.u-atlas .ua-field #from{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.u-atlas .ua-field #whole{order:4;flex:none;min-height:30px;padding:2px 13px;border:1px solid #86a698;border-radius:22px;font-size:13px;color:#d9eee2;background:#16383a;white-space:nowrap}
.u-atlas .ua-field #whole:hover{background:#28514a}
.u-atlas .ua-field #whole[aria-pressed=true]{color:#2a1c0a;background:#e5b663;border-color:#ffe3a0;font-weight:700}
.touch-ui .u-atlas .ua-field #whole{min-height:44px;padding:2px 16px}
.u-atlas .ua-field #drops.whole #loot{grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px}
.touch-ui .u-atlas .ua-field #drops #loot{grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px}
.u-atlas .ua-field #detail{border-radius:10px;border:1px solid #3d6057;background:#061d1ec4;padding:9px 15px;margin-top:9px;justify-content:space-between}
.u-atlas .ua-field #detail small{display:block;font-size:12px;color:#abc7bd}
/* ภาพรวมของยาวหลายแถว: กล่องรายละเอียดเกาะขอบล่างระหว่างเลื่อน สูงคงที่ให้ของไม่ขยับใต้เมาส์ · .dock เริ่มต่ำกว่าสองแถวแรก เปิดมาจึงเห็นของก่อนเสมอ */
.u-atlas .ua-field #drops.whole{--box:132px;position:relative;padding-bottom:calc(var(--box) + 9px)}
.touch-ui .u-atlas .ua-field #drops.whole{--box:146px}
.u-atlas .ua-field #drops.whole .dock{position:absolute;inset:132px 0 0;display:flex;flex-direction:column;justify-content:flex-end;pointer-events:none}
.u-atlas .ua-field #drops.whole #detail{pointer-events:auto;flex:none;position:sticky;bottom:0;z-index:1;display:grid;align-items:stretch;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);gap:5px 10px;box-sizing:border-box;height:var(--box);margin:0;padding:6px 10px 9px;border-color:#b3965a;background:#09201f;box-shadow:0 -5px 12px #0009}
.u-atlas .ua-field #detail .what{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 9px;min-width:0}
.u-atlas .ua-field .by{align-self:center}
.u-atlas .ua-field .sources{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:3px 8px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b59963 #0b2225}
.u-atlas .ua-field .sources>*{display:flex;justify-content:space-between;align-items:center;gap:0 8px;min-height:25px;padding:1px 8px;box-sizing:border-box;text-align:left;border-radius:6px;font-size:13px;background:#14343480}
.u-atlas .ua-field .sources>.long{grid-column:1/-1;flex-wrap:wrap}
.u-atlas .ua-field .sources>button{border:1px solid #3d6057}
.u-atlas .ua-field .sources>button:hover{background:#28514a}
.u-atlas .ua-field .sources>div{border:1px solid #6b4a35;background:#35231bb0}
.u-atlas .ua-field .sources span{min-width:0;line-height:1.3}
.u-atlas .ua-field #detail .sources b{flex:none;margin-left:auto;font-size:13px}
.touch-ui .u-atlas .ua-field .sources>*{min-height:44px}
.u-atlas .ua-field .chance{text-align:right}
.u-atlas .ua-field #detail b{color:#a4f6d5;font-size:18px}
.u-atlas .ua-field #boss{gap:15px;padding:13px 17px;width:100%;text-align:left;position:relative;overflow:hidden;border:1px solid #b78e5f;border-radius:13px;background:linear-gradient(100deg,#251626ee,#43282dfa 53%,#2a1a28ea),url("/art/v71/map/meadow-01.webp") 40% 50%/cover}
.u-atlas .ua-field #boss:before{content:"";position:absolute;inset:4px;border-radius:9px;border:1px solid #efc88e26;pointer-events:none}
.u-atlas .ua-field .royal{display:block;position:relative;width:72px;flex:none;margin:4px 0 0}
.u-atlas .ua-field .royal .portrait{width:100%;border:2px solid #d3ad62;border-radius:50%;box-shadow:0 0 12px #ffc36028}
.u-atlas .ua-field .crown{position:absolute;top:-16%;left:0;width:54%;transform:rotate(-17deg);filter:drop-shadow(0 1px 1px #000)}
.u-atlas .ua-field .spec{display:flex;flex-direction:column;gap:1px}
.u-atlas .ua-field .spec small,.u-atlas .ua-field dialog small{color:#ffd693;font-size:12px}
.u-atlas .ua-field .spec strong{font-size:19px;color:#ffe9c2}
.u-atlas .ua-field .boss-lvl{font-size:13px;color:#ffd3a2}
.u-atlas .ua-field #boss-elem,.u-atlas .ua-field #bossstat{gap:8px}
.u-atlas .ua-field .more{margin-left:auto;color:#ffdfae;font-size:13px}
.u-atlas .ua-field summary{font-size:14px;color:#acdaca;padding:15px 0 4px}
.u-atlas .ua-field details{font-size:14px;color:#d6e2da}
.u-atlas .ua-field dl{display:grid;grid-template-columns:85px 1fr}
.u-atlas .ua-field dd{margin:0}
.u-atlas .ua-field dt{color:#e7c58a}

.u-atlas .ua-field .portrait{background-image:url("/art/youngleaf/concepts.png")}
.u-atlas .ua-field :is(.line,.props,.el,#detail,#boss,#boss-elem){display:flex;align-items:center}
.u-atlas .ua-field #loot button{padding:0}
.u-atlas .ua-field .ua-range{font-size:14px;text-align:center}
.u-atlas .ua-field .ua-range span{display:block;font-size:12px}
.u-atlas .ua-field #ua-lore{color:#f6d9b1;padding:10px;font-size:14px;background:#322323}
.u-atlas .ua-field #travel{margin-top:0}
@container(max-width:470px){
.u-atlas .ua-field #pad{padding:0 10px 15px}
.u-atlas .ua-field #roster{gap:5px}
.u-atlas .ua-field #roster button{gap:6px;padding:5px}
.u-atlas .ua-field #roster button[aria-pressed=true]:after{display:none}
.u-atlas .ua-field #roster .portrait{width:clamp(36px,12cqw,52px)}
.u-atlas .ua-field .copy b{font-size:clamp(12px,3.7cqw,15px)}
.u-atlas .ua-field .props,.u-atlas .ua-field .el{gap:3px;font-size:12px}
.u-atlas .ua-field .more{font-size:12px}
.u-atlas .ua-field .spec strong{font-size:16px}
.u-atlas .ua-field .line{margin:11px 0 6px}
.u-atlas .ua-field #hero{padding:10px 12px;height:96px}
.u-atlas .ua-field #hero h2{font-size:24px}
.u-atlas .ua-field #detail{padding:7px 9px;font-size:14px}
}
@container(max-width:340px){
.u-atlas .ua-field .line{gap:8px}
.touch-ui .u-atlas .ua-field #whole{padding:2px 11px}
.u-atlas .ua-field .copy{min-width:0}
.u-atlas .ua-field .copy b{white-space:normal}
.u-atlas .ua-field .props{flex-wrap:wrap}
.u-atlas .ua-field .sources span{font-size:12px}
}
`;
