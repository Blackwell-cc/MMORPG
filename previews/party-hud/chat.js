// Static UI states only. All three layouts use the same conversation.
const feed=[
 ['Mali','ฉันจะไปช่วย Theo เอง','../../art/proposals/mage-class1/A.png','14:32'],
 ['Rin','ฝากดู Luna ด้วยนะ','../../art/final/village-v69/hunter.png','14:32'],
 ['Aster','ได้เลย เดี๋ยวฉันคุ้มกันให้','../../art/final/warrior-v8/idle.png','14:33']
]
const send='<svg width="21" height="21" viewBox="0 0 24 24" fill="#305045"><path d="M1 2.5 23 12 1 21.5 4 13.6 17 12 4 10.4Z"/></svg>'
const tabs='<div class="channels"><span>ทั้งหมด</span><span>โลก</span><span>ปาร์ตี้</span><span>กิลด์</span><span>ส่วนตัว</span><b>•••</b></div>'
const composer='<div class="composer"><b>ปาร์ตี้</b>กด Enter เพื่อแชต'+send+'</div>'
// The separator is display text, never part of the player's name.
const sender=who=>'<strong>'+who+':</strong> '
function card(k){
 const lines=feed.map(([who,txt,src,time],i)=>{
  const head='<div class="headpic"><img src="'+src+'"></div>'
  const name=k==='A'?sender(who):'<strong>'+who+'</strong>'
  const info='<div class="msg">'+name+txt+'</div>'
  return '<div class="entry p'+i+'">'+(k==='B'?head:'')+info+(k==='C'?'':'<time>'+time+'</time>')+'</div>'
 }).join('')
 return '<div class="chat chat'+k+'">'+(k==='A'?tabs:k==='B'?'<div class="chTop"><i></i>ปาร์ตี้ <span>5 / 5</span><b>เปลี่ยนช่อง　⌄</b></div>':'')+
 '<div class="feed">'+lines+'</div>'+composer+'</div>'
}
window.placeChat=async k=>{
 document.querySelector('.chat')?.remove()
 document.body.insertAdjacentHTML('beforeend',card(k))
 await Promise.all([...document.images].map(i=>i.decode()))
 await document.fonts.ready
 const chat=document.querySelector('.chat').getBoundingClientRect()
 if(chat.top<document.querySelector('aside').getBoundingClientRect().bottom+12||chat.right>=500||chat.bottom>1060)throw Error('chat placement '+k)
 for(const el of document.querySelectorAll('.chat,.entry,.msg,.channels,.composer,.chTop')){
  if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)throw Error(k+' '+el.className+' overflow')
 }
}
// Recreate the lower-left corner three times for a single at-a-glance comparison.
window.compareChat=async()=>{
 const canvas=document.querySelector('canvas'),panel=document.querySelector('aside')
 const board=document.createElement('div')
 board.id='compare'
 for(const [i,label] of ['แถบสลับช่อง','รูปสมาชิก','ข้อความลอย'].entries()){
  const key='ABC'[i],col=document.createElement('div')
  col.innerHTML='<div class="caption"><b>'+key+'</b>'+label+'</div><div class="view"></div>'
  const view=col.lastChild,bg=canvas.cloneNode()
  bg.getContext('2d').drawImage(canvas,0,0)
  view.append(bg,panel.cloneNode(true))
  view.insertAdjacentHTML('beforeend',card(key))
  board.append(col)
 }
 document.body.replaceChildren(board)
 await Promise.all([...document.images].map(i=>i.decode()))
 await document.fonts.ready
}
