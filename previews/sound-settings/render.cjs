// Render stills only. Run with Node, Playwright and Chrome. No game or audio code.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const base = pathToFileURL(__dirname + path.sep).href
const art = '../../art/final/quest-ui-v71/'
const icon = id => `<i class="icon" style="background-position:${id%5*25}% ${Math.floor(id/5)*25}%"></i>`
const glyph = {
  sound:'<path d="M4 12h6l9-7v22l-9-7H4z" fill="currentColor"/><path d="M23 11q4 5 0 10M26 7q8 9 0 18"/>',
  off:'<path d="M3 12h6l9-7v22l-9-7H3z" fill="currentColor"/><path d="m23 13 6 6m0-6-6 6"/>',
  hud:'<rect x="2" y="5" width="28" height="19" rx="3"/><path d="M11 28h10M16 24v4M6 10h8M6 14h4M22 19h4"/>',
  play:'<path fill="currentColor" d="M9 5v22l17-11z"/>',
  reset:'<path d="M5 14a11 11 0 1 1 2 10M4 6v9h9"/>',
  save:'<path d="M4 12v15h24V12L20 4H4v8M9 4v9h12V5M10 27v-9h12v9"/>'
}
const svg = id => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${glyph[id]}</svg>`
const toggle = on => `<b class="switch ${on?'':'off'}">${on?'เปิด':'ปิด'}</b>`
const bar = (label, value, position = value, off = false) => `
  <div class="bar ${off?'muted':''}">
    <label>${label}</label>
    <div class="rail"><div style="width:${position}%"></div></div>
    <output>${value}%</output>
  </div>`
const header = text => `<header>${icon(8)}${text}<img src="${art}close.png"></header>`
const reset = `<span class="reset">${svg('reset')}คืนค่าเริ่มต้น</span>`
const test = `<span class="test">${svg('play')}ลองฟัง</span>`
const save = `<small>${svg('save')}บันทึกอัตโนมัติในเครื่องนี้</small>`
const hud = bar(svg('hud')+'ขนาด HUD',85,100*10/35)
const master = `<div class="title">${svg('sound')}เสียงเกม${toggle(true)}</div>`
const layouts = {
  A: `${header('ตั้งค่า')}
    <section>
      <div class="group">${master}
        ${bar('ระดับเสียง',70)}
        <div class="row hint">ปรับเสียงทั้งหมดพร้อมกัน${test}</div>
      </div>
      <div class="group">${hud}</div>
    </section><footer>${save}${reset}</footer>`,
  B: `${header('ตั้งค่า')}
    <section>
      <div class="hero">${master}${bar('เสียงรวม',70)}</div>
      <div class="row sub">ปรับแยกตามประเภท${test}</div>
      ${bar(icon(1)+'ต่อสู้และสกิล',80)}
      ${bar(icon(17)+'ฝีเท้า',35)}
      ${bar(icon(14)+'เก็บของและเลเวลอัป',60)}
      <div class="line"></div>${hud}
    </section><footer>${save}${reset}</footer>`,
  C: `${header('ตั้งค่าด่วน')}
    <section>
      <div class="title">${svg('off')}เสียงเกม${toggle(false)}</div>
      ${bar('ระดับเสียง',70,70,true)}
      <div class="hint">เปิดเสียงอีกครั้งเพื่อใช้ระดับเดิม</div>
      <div class="line"></div>${hud}
    </section><footer>${save}${reset}</footer>`
}
async function render() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage()
    await page.goto(base+'sheet.css')
    const failures = []
    page.on('requestfailed',r=>failures.push(r.url()))
    page.on('pageerror',e=>failures.push(e.message))
    for (const [width,height] of [[1280,720],[1920,1080],[2560,1080],[1366,768]]) {
      await page.setViewportSize({width,height})
      for (const [id,html] of Object.entries(layouts)) {
        const bg = width >= 1920 ? 1920 : 1366
        await page.setContent(`<!doctype html><html lang="th"><base href="${base}">
          <link rel="stylesheet" href="sheet.css">
          <body class="${id}" style="background-image:url(../../coord/screens-v81/${bg}-01-hud-v34.jpg)">
          <main>${html}</main></body></html>`,{waitUntil:'load'})
        const errors = await page.evaluate(async()=>{
          await document.fonts.ready
          const problems = []
          for (const font of document.fonts) if(font.status!=='loaded') problems.push(font.family)
          const rect = e => e.getBoundingClientRect()
          const box = rect(document.querySelector('main'))
          if(box.x<8 || box.y<8 || box.right>innerWidth-8 || box.bottom>innerHeight-8) problems.push('frame')
          for(const el of document.querySelectorAll('header, footer, .row, .title, .bar, label, small, output')) {
            if(el.scrollWidth > el.clientWidth+1 || el.scrollHeight > el.clientHeight+1) problems.push(el.textContent)
            const children = [...el.children]
            if(children.some((child,i)=>i && rect(child).left<rect(children[i-1]).right-1)) problems.push('overlap '+el.textContent)
          }
          return problems
        })
        if(errors.length) failures.push({width,id,errors})
        if(width===1366) await page.screenshot({path:path.join(__dirname,id+'.jpg'),quality:95})
      }
    }
    const names = {A:'ปรับเสียงรวม', B:'แยกกลุ่มเสียง', C:'ตั้งค่าด่วน'}
    await page.setViewportSize({width:1650,height:710})
    await page.setContent(`<!doctype html><html lang="th"><base href="${base}">
      <link rel="stylesheet" href="sheet.css"><body class="compare">
      ${Object.entries(layouts).map(([id,html])=>`<article class="${id}"><h2>${id}　·　${names[id]}</h2><main>${html}</main></article>`).join('')}
      </body></html>`)
    await page.evaluate(async()=>{
      await document.fonts.ready
      for(const panel of document.querySelectorAll('main')){
        const r = panel.getBoundingClientRect()
        if(r.left<8 || r.right>innerWidth-8 || r.bottom>innerHeight-8) throw Error('Comparison outside canvas')
      }
    })
    await page.screenshot({path:path.join(__dirname,'compare.png')})
    if(failures.length) throw Error(JSON.stringify(failures))
    console.log('PASS: 3 stills × 4 desktop sizes, bounds, rows, fonts and local assets')
  } finally { await browser.close() }
}
render().catch(e=>{console.error(e);process.exitCode=1})
