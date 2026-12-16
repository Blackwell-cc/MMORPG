// Alternate V47 stills. Keep the original frames and their tuning intact.
module.exports = function conditions({skills, state, icon, g, pill, bonus}) {
  const skill = skills.cleave;
  const needs = [];
  for (let step = skill.need; step; step = skills[step[0]].need) {
    const [id, level] = step;
    const met = state.ranks[id] >= level;
    needs.unshift(`<div class="req ${met ? 'met' : 'missing'}">
      ${icon(id, 40)}<b>${skills[id].name}</b><span>Lv. ${level}</span>
      <i class="tick">${met ? g('check', 18) : ''}</i></div>`);
  }
  const ready = state.ranks.sweep >= skill.need[1];
  return `<div class="identity">${icon('cleave',68)}
    <div><small>คมดาบ　<span class="pill active">กดใช้</span></small><h1>${skill.name}</h1></div>
    <div class="level">Lv. 0 <small>/ 10</small><div class="ticks">${'<i></i>'.repeat(10)}</div></div></div>
    <p class="desc">ฟันหนักใส่ศัตรูหนึ่งตัว สร้าง<b>ความเสียหายกายภาพ</b><br>ศัตรูรอบเป้าหมายรับความเสียหาย 50% ของเป้าหมายหลัก</p>
    <div class="cost">${pill('drop','มานา',skill.mp+' MP')}${pill('clock','คูลดาวน์',skill.cd+' วินาที')}${pill('bolt','ออกท่า','0.35 วินาที')}</div>
    <h3>ความเสียหายต่อเป้าหมายหลัก</h3>
    <div class="compare"><div><small>ปัจจุบัน · Lv. 0</small><b style="font-size:23px">ยังไม่ได้เรียน</b></div>
    ${g('arrow',26)}<div><small>ถัดไป · Lv. 1</small><b>${skill.base}%</b> ของ ATK</div></div>
    <p class="example">ดาเมจกายภาพ = พลังโจมตี (ATK) × 2.10 ก่อนหักพลังป้องกัน<br>ถ้ามี ATK 100 เป้าหมายหลักจะได้รับ <b>210</b> หน่วย และเป้าหมายรอบข้าง <strong>105</strong> หน่วย</p>
    <h3>โบนัสตามระดับ</h3>
    ${bonus(5,'เพิ่มความเสียหายต่อศัตรูรอบเป้าหมายจาก 50% เป็น 70%')}
    ${bonus(10,'สร้างความเสียหายเพิ่ม 25% ต่อศัตรูที่มี HP ต่ำกว่า 30%')}
    <h3 class="req-title">เงื่อนไขการเรียน</h3>
    <div class="needs">${needs.join('')}</div>
    <div class="purchase"><div class="upgrade ${ready ? '' : 'disabled'}">
    ${g(ready?'up':'lock',22)}<div>เรียนสกิล Lv. 1<small>ใช้ 1 แต้ม</small></div></div></div>`;
};
