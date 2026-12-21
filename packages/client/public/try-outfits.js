// G7.100. The deployment supplies disposable sample access in its isolated room.
// No player credentials belong in source control or the main game's public folder.
(() => {
  const slotName = 'wardrobe-review';
  if (location.pathname !== '/try-outfits.html') {
    if (new URLSearchParams(location.search).get('slot') !== slotName) return;
    const link = document.createElement('a');
    link.href = '/try-outfits.html'; link.textContent = '↶ เปลี่ยนอาชีพลองชุด';
    link.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#173d30;color:#ffe4ac;border:1px solid #dbb664;border-radius:9px;padding:10px 18px;font:14px Tahoma;text-decoration:none';
    document.body.append(link);
    return;
  }
  const buttons = [...document.querySelectorAll('button[data-job]')];
  const status = document.querySelector('#status');
  let entering = false;
  for (const button of buttons) button.addEventListener('click', async () => {
    if (entering) return;
    entering = true; buttons.forEach(b => b.disabled = true);
    status.textContent = 'กำลังเปิดตัวละครพร้อมอุปกรณ์…';
    try {
      const res = await fetch('/try-outfits-data.json', {cache:'no-store'});
      if (!res.ok) throw Error('ห้องลองชุดยังไม่พร้อม กรุณาลองใหม่');
      const config = await res.json(), job = button.dataset.job;
      if (config.roomUrl) {
        const target = new URL('/try-outfits.html',config.roomUrl);
        target.searchParams.set('job',job);
        location.assign(target.href);
        return;
      }
      const sample = config.characters?.[job];
      if (!sample?.playerKey || !config.inviteCode) throw Error('ไม่พบตัวทดลองของอาชีพนี้');
      const check = await fetch('/beta/invite', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:config.inviteCode})});
      if (!check.ok || !(await check.json()).ok) throw Error('ห้องลองชุดยังไม่พร้อมให้เข้า');
      const slot = job === 'warrior' ? slotName : `${job}.${slotName}`;
      const key = `upclass.playerKey.${slot}`;
      if (localStorage.getItem(key) !== sample.playerKey) {
        localStorage.removeItem(`upclass.reconnect.${slot}`);
        localStorage.removeItem(`upclass.room.${slot}`);
      }
      sessionStorage.removeItem(`upclass.reconnect.${slot}`);
      sessionStorage.removeItem(`upclass.room.${slot}`);
      localStorage.setItem(key, sample.playerKey);
      localStorage.setItem('upclass.invite',config.inviteCode);
      const params = new URLSearchParams({slot:slotName});
      params.set(job === 'warrior' ? 'play' : job, job === 'warrior' ? 'warrior' : '1');
      location.assign('/?'+params);
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'เข้าไม่ได้ กรุณาลองใหม่';
      entering = false; buttons.forEach(b => b.disabled = false);
    }
  });
  const selected = new URLSearchParams(location.search).get('job');
  buttons.find(button => button.dataset.job === selected)?.click();
})();
