// Build with pack.cjs. Only local template strings go through innerHTML.
;(()=>{
 /*STAMP*/
 const defaults={hud:85,names:true,damage:true,on:true,master:80,combat:100,steps:50,pickup:100,target:true,ring:true,dodge:true}
 const channels=["master","combat","steps","pickup"]
 function clean(input){
  const result={...defaults}
  for(const key in result){
   const value=input?.[key]
   if(typeof result[key]==="boolean"){if(typeof value==="boolean")result[key]=value}
   else if(Number.isFinite(value))result[key]=key==="hud"?Math.max(50,Math.min(110,5*Math.round(value/5))):Math.max(0,Math.min(100,Math.round(value)))
  }
  return result
 }
 class SettingsA extends HTMLElement {
  constructor(){
   super()
   this.attachShadow({mode:"open"})
   this.page=0;this.values=clean();this.channel="combat"
   this.resize=new ResizeObserver(()=>this.fit())
   this.keys=["1","2","3","4","5","6","7","8"]
   this.root=this.shadowRoot
   this.root.addEventListener("keydown",e=>{
    e.stopPropagation()
    if(e.key==="F7"){e.preventDefault();if(!e.repeat)this.mute()}
    if(e.key==="Escape"){e.preventDefault();this.emit("settings-close");return}
    if(e.key==="Tab"){
     const nodes=[...this.root.querySelectorAll('[tabindex="0"],input')]
     const edge=e.shiftKey?0:nodes.length-1
     if(this.root.activeElement===nodes[edge]){e.preventDefault();nodes[nodes.length-1-edge].focus()}
    }
    if((e.key==="Enter"||e.key===" ")&&e.target.tabIndex===0&&e.target.tagName!=="INPUT"){
     e.preventDefault();if(!e.repeat)e.target.click()
    }
   })
   for(const k of ["keyup","pointerdown","pointerup","click","wheel"])this.root.addEventListener(k,e=>e.stopPropagation())
  }
  connectedCallback(){
   const base=new URL(this.getAttribute("base")||"./",document.baseURI).href
   this.artRoot=base
   for(const [weight,file] of [["500","Medium"],["600","SemiBold"]]){
    if(![...document.fonts].some(f=>f.family==="SettingsPrompt"&&f.weight===weight)){
     const f=new FontFace("SettingsPrompt",'url("'+base+'assets/Prompt-'+file+'.ttf")',{weight})
     document.fonts.add(f);f.load()
    }
   }
   this.resize.observe(this);this.draw()
  }
  disconnectedCallback(){this.resize.disconnect()}
  fit(){
   this.style.setProperty("--fit",Math.max(0,Math.min(1,(this.clientWidth-32)/1116,(this.clientHeight-32)/690)))
  }
  emit(name,detail){this.dispatchEvent(new CustomEvent(name,{detail,bubbles:true,composed:true}))}
  apply(input){this.values=clean(input);if(this.isConnected)this.draw()}
  changed(){this.emit("settings-change",{...this.values})}
  mute(){this.values.on=!this.values.on;this.refresh();this.changed()}
  draw(){
   const all=s=>[...this.root.querySelectorAll(s)],one=s=>this.root.querySelector(s)
   const css=document.createElement("style")
   css.textContent=theme.replaceAll("url(assets/","url("+this.artRoot+"assets/")
   const box=document.createElement("main")
   box.id="window";box.className="A "+["display","sound","controls","gameplay"][this.page]
   box.setAttribute("role","dialog");box.setAttribute("aria-label","ตั้งค่า")
   box.innerHTML=templates[this.page]
   for(const img of box.querySelectorAll("img"))img.src=this.artRoot+img.getAttribute("src")
   this.root.replaceChildren(css,box);this.fit()
   const button=(el,fn,name,role="button")=>{
    el.tabIndex=0;el.setAttribute("role",role);el.onclick=fn
    if(name)el.setAttribute("aria-label",name)
   }
   all("nav b").forEach((el,i)=>{
    el.setAttribute("aria-pressed",String(i===this.page))
    button(el,()=>{this.page=i;this.draw();all("nav b")[i].focus()})
   })
   button(one("header img"),()=>this.emit("settings-close"),"ปิด")
   button(one(".ok"),()=>this.emit("settings-close"))
   button(one(".reset"),()=>{this.values=clean();this.channel="combat";this.refresh();this.changed()})
   if(this.hasAttribute("unsaved"))one(".autosave").textContent="ตัวอย่างชั่วคราวในหน้าต่างนี้"
   const flags=[["names","damage"],["on"],[],["target","ring","dodge"]][this.page]
   all(".toggle").forEach((el,i)=>{
    const k=flags[i]
    button(el,()=>{this.values[k]=!this.values[k];this.refresh();this.changed()},["แสดงชื่อผู้เล่น","แสดงตัวเลขความเสียหาย","เสียงเกม","แสดงชื่อมอนสเตอร์","วงแหวนใต้เป้าหมาย","แจ้งเตือนเมื่อหลบสำเร็จ"][Object.keys(defaults).filter(key=>typeof defaults[key]==="boolean").indexOf(k)],"switch")
   })
   all(".track").forEach((track,i)=>{
    const k=this.page===0?"hud":channels[i]
    const input=document.createElement("input")
    input.type="range";input.min=k==="hud"?50:0;input.max=k==="hud"?110:100;input.step=k==="hud"?5:1
    input.setAttribute("aria-label",k==="hud"?"ขนาด HUD":["เสียงรวม","ต่อสู้และสกิล","ฝีเท้า","เก็บของและเลเวลอัป"][i])
    input.oninput=()=>{
     this.values[k]=input.valueAsNumber
     if(i>0)this.channel=k
     this.refresh();this.changed()
    }
    track.append(input)
   })
   if(this.page===1)button(one(".test"),()=>this.emit("settings-listen",{channel:this.channel,values:{...this.values}}))
   if(this.page===0){
    all("canvas").forEach(el=>{
     const bar=document.createElement("span")
     bar.className="tray";bar.setAttribute("aria-hidden","true")
     ;[20,21,22,1,null,null,15,16].forEach((n,i)=>{
      const icon=document.createElement("i")
      icon.dataset.key=this.keys[i]??String(i+1)
      if(n!==null)icon.style.backgroundPosition=(n%5*25)+"% "+Math.floor(n/5)*25+"%"
      icon.className=["","cool","","","empty","lock","",""][i]
      icon.dataset.status=["","3","","","","","18","12"][i]
      bar.append(icon)
     })
     el.replaceWith(bar)
    })
   }
   this.refresh=()=>{
    all(".toggle").forEach((el,i)=>{
     const on=this.values[flags[i]]
     el.classList.toggle("off",!on);el.textContent=on?"เปิด":"ปิด";el.setAttribute("aria-checked",String(on))
    })
    all(".track").forEach((track,i)=>{
     const hud=this.page===0,v=this.values[hud?"hud":channels[i]]
     track.querySelector("input").value=v
     track.style.setProperty("--v",(hud?(v-50)*100/60:v)+"%")
     track.parentElement.querySelector(hud?"output":"strong").textContent=v+"%"
    })
    if(this.page===0){
     all(".tray").forEach((bar,i)=>bar.style.fontSize=(i?this.values.hud:85)*.218+"px")
     one(".sample:last-child strong").textContent=this.values.hud+"%"
    }
    if(this.page===3){
     one(".dodge").hidden=!this.values.dodge
     one(".target").classList.toggle("no-name",!this.values.target)
     one(".target").classList.toggle("no-ring",!this.values.ring)
    }
   }
   this.refresh()
  }
 }
 customElements.define("upclass-settings",SettingsA)
})()
