export const css=`
.u-atlas{position:absolute;inset:0;margin:auto;width:min(96%,1720px);height:min(94%,980px);display:flex;flex-direction:column;overflow:hidden;background:#0c2526;color:#ffefd0;border:2px solid #c89e59;border-radius:19px;box-shadow:0 0 0 4px #102020,0 16px 60px #000a;isolation:isolate;line-height:1.45}
.u-atlas button{font:inherit;cursor:pointer;color:inherit;background:none;border:0}
.u-atlas button:focus-visible,.wmap-continent:focus-visible{outline:3px solid #98ffea;outline-offset:-3px}
.u-atlas header,.u-atlas footer,.ua-row,.ua-lv,.ua-key{display:flex;align-items:center}
.u-atlas header{gap:14px;height:72px;flex:none;background:linear-gradient(110deg,#1d4742,#0b2529 65%);border-bottom:1px solid #b8985d;padding:8px 20px}
.u-atlas header img{height:100%;filter:drop-shadow(0 3px 3px #0007)}
.u-atlas h2,.u-atlas h3,.u-atlas h4,.u-atlas p{margin:0;font-weight:600}
.u-atlas h2{font-size:26px;white-space:nowrap;letter-spacing:.2px}
.u-atlas .ua-whole{background:#102b2a;color:#f6d598;border:1px solid #8b825b;margin-left:4px;white-space:nowrap;padding:5px 13px;border-radius:20px;font-size:15px}
.u-atlas .ua-back{padding:7px 18px;border-radius:7px;font-size:15px;white-space:nowrap}
.u-atlas .ua-back:hover,.u-atlas .ua-home:hover{color:#93f5dc;background:#234c49}
.u-atlas .ua-back{margin-left:auto;border:1px solid #b99562}
.u-atlas .ua-close{width:38px;height:38px;font:28px/1 Tahoma;color:#ffe9b5;background:#6f3524;border-radius:50%;border:2px solid #e5bb75;flex:none}
.u-atlas .ua-close:hover{background:#a2462c}
.ua-body{display:grid;grid-template-columns:minmax(0,1fr) clamp(410px,32%,520px);flex:1;min-height:0}
.ua-left{display:flex;flex-direction:column;min-width:0;min-height:0}
.ua-window{flex:1;display:flex;align-items:center;min-height:0;background:radial-gradient(ellipse at center,#365948,#0a1e1f);overflow:hidden;position:relative}
.ua-window:before{content:"";position:absolute;inset:-20px;background:url("/art/atlas/patch1.webp") center/cover;opacity:.28;filter:blur(12px) grayscale(.65)}
.ua-hero{margin-left:auto;color:#b4decd;font-size:14px;white-space:nowrap}
.u-atlas .ua-back{margin-left:4px}
.ua-land{width:100%;height:100%;position:absolute;inset:0;display:block;filter:drop-shadow(0 4px 12px #0006)}
.ua-zone{cursor:pointer;fill:transparent;stroke-linejoin:round;outline:none}
.ua-zone[aria-pressed=true]{fill:#ffe39225;stroke:#ffe28b;stroke-width:3px;filter:drop-shadow(0 1px 2px #643900)}
.ua-zone:hover,.ua-zone:focus-visible{fill:#8effe629;stroke:#b8fff7;stroke-width:2.6px}
.ua-land.far .ua-zone:is(:hover,:focus-visible,[aria-pressed=true]){stroke-width:5px}
.u-atlas footer{flex:none;justify-content:space-between;gap:8px;min-height:49px;padding:5px 15px;border-top:1px solid #aa8e56;background:#102f2e;font-size:14px}
.u-atlas .ua-home{border-radius:8px;padding:6px 10px;color:#9df6df}
.ua-key{font-size:13px;color:#e1cfaa;white-space:pre}.ua-key img{width:17px}
.ua-grey{width:15px;height:15px;display:inline-block;flex:none;border-radius:4px;border:1px solid #cfcfcf;background:linear-gradient(135deg,#9a9a9a,#4c4c4c);margin-right:3px}
.ua-unseen>img{filter:grayscale(1) brightness(.82)}
.u-atlas .ua-unseen .ua-tag{color:#efefef;background:#3a3a3a;border-color:#b5b5b5}
.u-atlas .ua-how{margin-top:11px;padding:9px 13px;border:1px solid #d9a94e;border-radius:9px;background:#3b2f1acc;color:#ffe6b0;font-size:14.5px;line-height:1.5}
.u-atlas aside{container-type:inline-size;min-width:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b59963 #0b2225;border-left:1px solid #bc9d63;background:linear-gradient(155deg,#163c39,#0a2023)}
.ua-cover{position:relative;aspect-ratio:2.22;overflow:hidden;border-bottom:1px solid #c6a66b;background:#1e3b38}
.ua-cover>img{width:100%;height:100%;object-fit:cover;display:block}
.ua-tag{display:inline-block;color:#b6ffe1;background:#06493f;border:1px solid #8fe4bc;padding:3px 12px;border-radius:25px;font-size:13px;font-weight:600}
.ua-cover .ua-tag{position:absolute;bottom:10px;left:15px;box-shadow:0 2px 6px #0009}
.ua-locked{background-size:470%;filter:grayscale(.85);display:grid;place-items:center}
.ua-locked>img{width:54px;height:54px;filter:drop-shadow(0 2px 6px #000)}
.ua-locked+.ua-info .ua-tag{color:#ffdea8;background:#372c21;border-color:#c6a66b;margin-bottom:8px}
.ua-info{padding:14px 20px 18px;font-size:15px}
.u-atlas h3{font-size:25px;line-height:1.35;color:#fff2cf}
.ua-lv{justify-content:space-between;flex-wrap:wrap;gap:4px 8px;margin-top:4px;color:#9df2d9;font-size:14px}
.u-atlas h4{display:flex;align-items:center;gap:10px;font-size:14px;color:#f2cd88;margin:14px 0 4px}
.u-atlas h4:after{content:'';height:1px;flex:1;background:linear-gradient(90deg,#c9ae705c,transparent)}
.u-atlas p{color:#f0f5e8;font-size:14px;font-weight:500;line-height:1.6;overflow-wrap:anywhere}
.u-atlas .ua-warp{margin-top:12px;display:flex;flex-wrap:wrap;gap:8px}.u-atlas .ua-walk-go{flex:1 1 auto;padding:6px 14px;border:1px solid #ffe3a0;border-radius:7px;background:#d9a94e;color:#2a1c0a;font:inherit;font-size:15px;font-weight:700;white-space:nowrap;cursor:pointer}.u-atlas .ua-walk-go:hover{background:#f3cb77}.u-atlas .ua-walk-go:focus-visible{outline:2px solid #93f5dc;outline-offset:2px}.u-atlas .ua-warp small{color:#9fbdb1;font-size:12px;font-weight:600}.u-atlas .ua-warp-wait:not([hidden]){flex:1 0 100%;color:#ffcf8a;font-size:14px;font-variant-numeric:tabular-nums}.u-atlas .ua-warp-go:disabled{opacity:.5;cursor:not-allowed;color:#f6d598;background:#102b2a}.u-atlas .ua-warp-go{padding:5px 12px;border:1px solid #b99562;border-radius:7px;background:#102b2a;color:#f6d598;font:inherit;font-size:14px;font-weight:700;white-space:nowrap;cursor:pointer}.u-atlas .ua-warp-go:hover{color:#93f5dc;background:#234c49}.u-atlas .ua-warp-go:focus-visible{outline:2px solid #93f5dc;outline-offset:2px}
.u-atlas p.ua-note{margin-top:9px;color:#b1c9bc;font-size:13px}
.u-atlas details{margin-top:10px;font-size:14px;color:#afebdd}.u-atlas summary{cursor:pointer}
.u-atlas .ua-row{width:100%;text-align:left;border-bottom:1px solid #72948747;gap:11px;padding:7px 4px;line-height:1.4;font-size:15px}
.u-atlas .ua-row:hover{background:#28514a;color:#ffdf98}
.ua-row i{display:grid;place-items:center;border-radius:50%;width:31px;height:31px;border:1px solid #b79c66;color:#f3ce87;background:#102624;font:20px Georgia}
.ua-row b{margin-left:auto;color:#ceba8a;font-size:22px}.ua-row small{display:block;color:#b4cec4;font-size:12px}
.ua-tip{pointer-events:none;position:absolute;background:#071e20f7;color:#ffefcc;border:1px solid #e3be76;border-radius:9px;padding:7px 13px;box-shadow:0 3px 14px #0007;font-size:14px}
@media(max-height:730px),(max-width:1000px){
.u-atlas header{height:55px;gap:8px;padding:6px 12px}.u-atlas h2{font-size:21px}.ua-info{padding:10px 14px}.u-atlas h3{font-size:21px}.u-atlas h4{margin-top:9px}.u-atlas footer{min-height:38px;padding:3px;font-size:12px}.ua-key{font-size:11px}.ua-cover{aspect-ratio:2.6}
}
@media(max-width:1100px){.ua-body{grid-template-columns:minmax(0,1fr) 360px}}
@media(max-width:960px){
.ua-hero{display:none}.u-atlas .ua-back{margin-left:auto}
.ua-body{grid-template-columns:minmax(0,1fr) 328px}.u-atlas .ua-whole,.u-atlas .ua-back{padding:5px 9px;font-size:13px}.u-atlas .ua-whole{margin:0}
}
@media(max-width:720px) and (orientation:portrait){
.ua-body{display:grid;grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr)}.ua-window{flex:none;height:auto;aspect-ratio:1.62}.u-atlas aside{border:0;border-top:1px solid #b8985d}.ua-cover{aspect-ratio:3.3}.ua-key{display:none}
}
@media(max-width:720px){
.u-atlas header{gap:5px;padding:5px 7px}.u-atlas header img{display:none}.u-atlas h2{font-size:16px}.u-atlas .ua-close{width:30px;height:30px;font-size:20px}.u-atlas .ua-whole,.u-atlas .ua-back{font-size:12px;padding:6px}.ua-key{display:none}
}
@media(max-width:374px){.u-atlas h2{display:none}}
`;
