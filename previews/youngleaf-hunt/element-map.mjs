// Each sprite is shared by the nameplate, minimap, full map and offline field guide.
const files=import.meta.glob('../../data/Monster/meadow-levels/elements/*.svg',{eager:true,query:'?url',import:'default'});
const icons=new Map(Object.entries(files).map(([path,src])=>{
  const image=new Image();
  image.src=src;
  return [path.split('/').at(-1).slice(0,-4),image];
}));
export const loadElements=()=>Promise.all([...icons.values()].map(img=>img.decode()));
const badge=key=>icons.get(key)??icons.get('normal');
export function drawElement(c,key,x,y,size){
  c.drawImage(badge(key),x-size/2,y-size/2,size,size);
}

// Keep markers in the same coordinate system as the host map. Only touch
// live nodes when the server sends a frame, or when M reopens the map.
const maps=new WeakMap();
export function drawFieldElements(dots,world,frame){
  if(!frame)return [];
  let layer=maps.get(dots);
  if(!layer){
    const legend=document.createElement('div');
    legend.className='element-list';
    dots.closest('.wmap-port').parentElement.querySelector('.wmap-foot').append(legend);
    layer={legend,nodes:new Map(),known:new Set()};
    maps.set(dots,layer);
  }
  if(layer.frame===frame)return layer.marks;
  layer.frame=frame;
  const marks=layer.marks=[];
  for(const [id,m] of frame.monsters){
    if(!m.hp)continue;
    const key=m.element??'normal',label=m.elementLabel??'ปกติ';
    if(!layer.known.has(key)){
      const item=document.createElement('span');
      item.append(badge(key).cloneNode(),label);
      layer.legend.append(item);layer.known.add(key);
    }
    let pin=layer.nodes.get(id);
    if(!pin){
      pin=document.createElement('button');
      pin.type='button';pin.className='element-mark';
      pin.addEventListener('pointerdown',e=>e.stopPropagation());
      dots.append(pin);layer.nodes.set(id,pin);
    }
    const text='Lv.'+m.level+' '+m.name+' · '+label;
    if(pin.dataset.label!==text){
      pin.dataset.label=text;
      pin.setAttribute('aria-label',text);
      pin.replaceChildren(badge(key).cloneNode());
    }
    const left=100*m.x/world.width,top=100*m.y/world.height;
    pin.style.left=left+'%';pin.style.top=top+'%';
    pin.classList.toggle('edge',left<15);
    marks.push({left,top});
  }
  for(const [id,pin] of layer.nodes)if(!frame.monsters.get(id)?.hp){
    pin.remove();layer.nodes.delete(id);
  }
  return marks;
}
