// From the repository root, run node previews/town-dialogue/verify.mjs
// Uses the existing preview's Playwright and installed Chrome. No server or game account needed.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('playwright')
const local = path => new URL(path, import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
const sizes = [[1366,860],[1920,1080],[844,390],[390,844],[320,700],[2560,1080],[1080,2340]]
const errors = []
try {
  const page = await browser.newPage()
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.url()))
  page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()) })
  await page.goto(local('index.html').href)
  const result = await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([500,600].map(async w => {
      if (!(await document.fonts.load(w + ' 17px Prompt')).length) throw Error('Missing Prompt ' + w)
    }))
    // V71 dialogue text areas in town-panels.ts, D2 lines in shop-d2.ts, guild prompts in V109b.
    const el = document.body.appendChild(document.createElement('div'))
    const issues = []
    let shopMax = 0
    for (const {id, channel, pages} of book.lines) {
      const check = (t, width, height, font, lh) => {
        el.style.cssText = 'position:fixed;width:' + width + 'px;font:500 ' + font + 'px/' + lh + 'px Prompt'
        el.textContent = t
        if (el.scrollHeight > height || el.scrollWidth > width) issues.push({ id, t, width, height })
      }
      for (const t of pages) {
        if (channel === 'ร้าน') {
          check(t, 270, 22, 15, 22)
          el.style.width = 'max-content'
          shopMax = Math.max(shopMax, el.offsetWidth)
        }
        if (channel === 'คุย') {
          check(t, 457, 59, 17, 25.5)
          check(t, 115, 116, 15, 22.5)
        }
        if (['Q02','Q16'].includes(id)) check(t, 731, 35, 23, 34.5)
      }
    }
    el.remove()
    return { people: book.people.length, cues: book.lines.length, shopMax, issues }
  })
  assert.deepEqual(result.issues, [])
  const nav = page.locator('#chapters button')
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height})
    const seen = []
    for (let i=0; i<7; i++) {
      await nav.nth(i).click()
      const check = await page.evaluate(async () => {
        await Promise.all([...document.images].map(img => img.decode()))
        const bad = [...document.querySelectorAll('article, .bio, .text, .heading, p, .cover, nav, aside, main')]
          .filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        return { ids: Array.from(document.querySelectorAll('article'), e => e.id),
          overflow: document.documentElement.scrollWidth > innerWidth || bad.length > 0 }
      })
      assert(!check.overflow, width + ' chapter ' + i)
      seen.push(...check.ids)
    }
    assert.equal(new Set(seen).size, result.cues)
    assert.equal(await page.locator('.bio').count(), result.people)
    console.log('PASS', width, height, seen.length, 'cues')
  }
  await page.locator('.bio').first().click()
  assert.equal(await page.locator('#cast').inputValue(), 'มีนา')
  await page.selectOption('#cast', 'พริม')
  assert.equal(await page.locator('.speaker').first().textContent(), 'พริม')
  await page.fill('#search', 'R03')
  assert.equal(await page.locator('article').count(), 1)
  assert.match(await page.locator('#R03').textContent(), /หมวกสีม่วง/)
  await page.fill('#search', 'นาเดีย')
  assert.match(await page.locator('#F02').textContent(), /ครูนาเดีย/)
  await page.selectOption('#cast', 'นาเดีย')
  assert.equal(await page.locator('#T01 .speaker').textContent(), 'นาเดีย')
  await page.fill('#search', 'ค้นหาไม่เจอ')
  assert.equal(await page.locator('article').count(), 0)
  await page.locator('#reset').focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('article').count(), 18)
  await page.setViewportSize({width:1366,height:860})
  await page.reload()
  await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0,0) })
  assert.deepEqual(errors, [])
  assert.equal(await page.locator('#chapters button').count(), 7)
  const stories = await browser.newPage()
  stories.on('pageerror', e => errors.push(e.message))
  stories.on('requestfailed', r => errors.push([r.url(), r.failure()?.errorText]))
  await stories.goto(local('index.html#side-stories').href)
  assert.equal(await stories.locator('article').count(), 24)
  assert.equal(await stories.locator('#M01 .speaker').textContent(), 'นาเดีย')
  await stories.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
  assert.deepEqual(errors, [])
  if (process.argv.includes('--capture')) {
    await page.screenshot({path:fileURLToPath(local('reader.jpg')),quality:91})
    writeFileSync(local('checks.json'), JSON.stringify({chrome: browser.version(), sizes, ...result, errors}, null, 2) + '\n')
  }
  console.log('PASS speaker filters, search, keyboard and text sizes', result)
} finally {
  await browser.close()
}
