export const ITEMS={
  iron:{name:'ดาบเหล็ก',slot:'mainHand',tipScale:1,color:'#c8d3d7'},
  azure:{name:'ดาบผลึกคราม',slot:'mainHand',tipScale:1.23,drawBlade:drawCrystalBlade},
};

export function weaponTip(item,[rx,ry,tx,ty]){
  const scale=ITEMS[item].tipScale;
  return [rx+(tx-rx)*scale,ry+(ty-ry)*scale];
}

export function drawWeaponBlade(ctx,item,mount){
  const {drawBlade,tipScale}=ITEMS[item];
  if(drawBlade)drawBlade(ctx,tipScale,...mount);
}

// Blade space uses the guard as the origin and aims along the positive x axis.
function drawCrystalBlade(ctx,tipScale,rx,ry,tx,ty,halfWidth){
  const length=Math.hypot(tx-rx,ty-ry);
  ctx.save();
  ctx.translate(rx,ry);
  ctx.rotate(Math.atan2(ty-ry,tx-rx));
  ctx.scale(length,halfWidth);
  ctx.lineJoin='round';

  ctx.beginPath();
  ctx.moveTo(.012,-.97);
  ctx.lineTo(.22,-1.48);
  ctx.lineTo(.81,-1.25);
  ctx.lineTo(tipScale,0);
  ctx.lineTo(.81,1.25);
  ctx.lineTo(.22,1.48);
  ctx.lineTo(.012,.97);
  ctx.closePath();
  const steel=ctx.createLinearGradient(0,-1.48,0,1.48);
  steel.addColorStop(0,'#daffff');
  steel.addColorStop(.45,'#81dbe9');
  steel.addColorStop(.52,'#4298b5');
  steel.addColorStop(1,'#164e71');
  ctx.fillStyle=steel;
  ctx.fill();
  ctx.strokeStyle='#172c44';
  ctx.lineWidth=.061;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(.083,-.24);
  ctx.lineTo(.26,-.12);
  ctx.lineTo(1.15,-.065);
  ctx.lineTo(.77,.24);
  ctx.lineTo(.30,.56);
  ctx.lineTo(.11,.37);
  ctx.closePath();
  ctx.fillStyle='#24759b';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(.26,-1.18);
  ctx.lineTo(.79,-1.00);
  ctx.lineTo(1.15,-.12);
  ctx.strokeStyle='#ecffffb8';
  ctx.lineWidth=.085;
  ctx.stroke();
  ctx.restore();
}

export function drawItemIcon(ctx,item,x,y,size){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.75);
  ctx.scale(size,size);
  ctx.lineJoin='round';
  ctx.fillStyle='#4b3027';
  ctx.beginPath();ctx.roundRect(-.52,-.095,.55,.19,.08);ctx.fill();
  ctx.fillStyle='#ddb36c';
  ctx.beginPath();ctx.arc(-.49,0,.115,0,Math.PI*2);ctx.fill();
  if(ITEMS[item].drawBlade)drawWeaponBlade(ctx,item,[0,0,.61,0,.105]);
  else{
    ctx.beginPath();
    ctx.moveTo(0,-.105);ctx.lineTo(.48,-.08);ctx.lineTo(.64,0);
    ctx.lineTo(.48,.08);ctx.lineTo(0,.105);ctx.closePath();
    ctx.fillStyle=ITEMS[item].color;ctx.fill();
  }
  ctx.fillStyle='#f0c37a';
  ctx.beginPath();ctx.roundRect(-.044,-.21,.09,.42,.04);ctx.fill();
  ctx.restore();
}
