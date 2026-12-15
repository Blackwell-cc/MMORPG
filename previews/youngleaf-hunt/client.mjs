import {LinkEmitter} from '../../packages/client/src/net/link.ts';
import {FIRST_MAP} from '@upclass/shared';
import {sweep} from 'virtual:v99f';
import {setFrame,loadArt} from './paint.mjs';
import {openLedger} from './ledger.mjs';
export {paintMonster,paintHealth} from './paint.mjs';

export class FieldLink{
  sessionId='fake-self';
  isFake=true;
  status='connecting';
  emitter=new LinkEmitter();
  on(name,cb){return this.emitter.on(name,cb)}
  rttMs(){return 4}
  async start(){
    const ui=document.querySelector('#gait-review');
    if(ui)ui.remove();
    document.title='UPCLASS Online · ล่ามอนทุ่งใบอ่อน';
    await loadArt();
    const display=openLedger(msg=>this.send('sell',msg),msg=>this.send('brew',msg));
    const ws=this.socket=new WebSocket('ws://'+location.host+'/field');
    ws.onmessage=({data})=>{
      const {at,players,monsters,drops,events}=JSON.parse(data);
      this.state={serverTime:at,mapId:FIRST_MAP.id,players:new Map(players),monsters:new Map(monsters),drops:new Map(drops)};
      setFrame(this.state);
      if(this.status!=='connected'){
        this.status='connected';this.emitter.emit('status','connected');
      }
      for(const [name,payload] of events){
        if(name==='ledger'||name==='catalog')display(name,payload);
        else if(name==='cast')sweep.start(...payload);
        else if(name==='sweep')sweep.contact(...payload);
        else this.emitter.emit(name,payload);
      }
    };
    ws.onclose=()=>{
      this.status='disconnected';
      const msg=document.createElement('button');
      msg.textContent='ขาดการเชื่อมต่อ · เริ่มใหม่';msg.onclick=()=>location.reload();
      msg.style.cssText='position:fixed;z-index:999;inset:45% auto auto 40%;padding:16px';
      document.body.append(msg);
    };
  }
  send(key,msg){
    if(this.socket?.readyState!==1)return false;
    this.socket.send(JSON.stringify([key,msg]));return true;
  }
  sendInput(m){return this.send('move',m)}
  sendDash(m){return this.send('dash',m)}
  sendAttack(m){return this.send('hit',m)}
  sendPickup(m){return this.send('pickup',m)}
  sendUseItem(m){return this.send('use',m)}
  sendAllocateStats(m){return this.send('stats',m)}
  sendLearnSkills(m){return this.send('skills',m)}
  sendInteract(){return false}
  debugDrop(){}
}
