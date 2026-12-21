const attacks = [
  ['ไฟ','Fire Ball','ลูกไฟระเบิดวงเล็กรอบเป้า','ขั้น I Lv. 5 ทำให้ลุกไหม้','ขั้น III ขยายวงระเบิด','#ad4b28','#ff9f40'],
  ['น้ำแข็ง','Ice Lance','แท่งน้ำแข็งพุ่งเป็นแนว โดนศัตรูตลอดทาง','ขั้น I Lv. 5 ทำให้ช้าลง','ขั้น III มีโอกาสแช่แข็ง บอสชะงักแทน','#207099','#9ce8ff'],
  ['สายฟ้า','Chain Lightning','สายฟ้าชิ่งจากเป้าหนึ่งไปยังอีกเป้า','ขั้น I Lv. 5 มีโอกาสช็อคและรับความเสียหายเพิ่ม','ขั้น III เพิ่มความแรง 200% ตามแผน','#395eaa','#a8bdff'],
  ['ดิน','Earth Spike','หินพุ่งขึ้นจากพื้นเป็นวง','ขั้น I Lv. 5 ทำให้ชะงัก ยกเว้นบอส','ขั้น III ทำให้สตัน บอสชะงักแทน','#88502e','#ffbe7d'],
  ['วิญญาณ','Spirit Burst','ระเบิดเป้าเดียว คูลดาวน์สั้น','ขั้น I Lv. 5 เพิ่มความแรง','ขั้น III แรงขึ้นและระเบิดหมู่ขนาดเท่า Fire Ball ขั้น I','#824cb1','#fd9bdf'],
];
const tiers = ['I','II','III'];
export const paths = attacks.map(([label,name,base,milestone,final,color,light], element) =>
  tiers.map((tier, step) => ({
    id: `${element}-${step}`, name: `${name} ${tier}`, label, element, step, color, light,
    max: [5,4,1][step], prerequisite: step ? [`${element}-${step-1}`, [5,4][step-1]] : null,
    detail: step === 2 ? final : `${base} · ${milestone}`, icon: [step,element],
  }))
);
const advanced = [
  ['Meteor Shower','อุกกาบาตตกเป็นระลอก · Lv. 5 พื้นที่เพิ่ม · Lv. 10 รวมเป็นลูกใหญ่โจมตีครั้งเดียว ความแรง +360% ตามแผน'],
  ['Ice Storm','พายุน้ำแข็งทำให้ช้าลง · Lv. 5 มีโอกาสแช่แข็ง · Lv. 10 แรงและกว้างขึ้น'],
  ['Lightning Storm','สายฟ้าลงซ้ำในพื้นที่ · Lv. 5 แรงขึ้น · Lv. 10 แรงและกว้างขึ้น'],
  ['Earthquake','พื้นดินสั่นเป็นระลอก · Lv. 5 ทำให้ชะงักซ้ำ · Lv. 10 แรงและกว้างขึ้น'],
];
export const classTwo = advanced.map(([name,detail],element) => ({
  ...paths[element][0], id:`advanced-${element}`,name,detail,max:10,step:3,icon:[0,element+5],prerequisite:[paths[element][0].id,5],
}));
export const support = [
  [
    {name:'Mana Regen',max:10,detail:'เพิ่มการฟื้นฟูและมานาสูงสุด',icon:[1,5]},
    {name:'MATK Mastery',max:10,detail:'เพิ่ม MATK ต่อระดับ',icon:[1,6]},
  ],
  [
    {name:'Mana Shield',max:10,detail:'แบ่งความเสียหายที่ได้รับไปลงที่มานา',glyph:'⬡'},
    {name:'Haste',max:10,detail:'ร่ายไวขึ้นและลดคูลดาวน์',glyph:'ϟ'},
    {name:'MATK Buff',max:10,detail:'เพิ่ม MATK เป็นเปอร์เซ็นต์',glyph:'✦'},
    {name:'Slow Field',max:5,detail:'ทำให้ช้าลงต่อเนื่องในพื้นที่',glyph:'◎'},
    {name:'Reveal',max:1,detail:'เปิดเผยมอนสเตอร์ที่ซ่อนตัวหรือมุดดิน',glyph:'◉'},
  ],
].map((group,page) => group.map((skill,index) => ({...skill,id:`support-${page}-${index}`})));
export const skills = new Map([...paths.flat(),...classTwo,...support.flat()].map(skill => [skill.id,skill]));
export const rankOf = (ranks,id) => ranks.get(id) ?? 0;
export function canAdd(ranks,skill) {
  const required = skill.prerequisite;
  return rankOf(ranks,skill.id) < skill.max && (!required || rankOf(ranks,required[0]) >= required[1]);
}
export function canRemove(ranks,skill) {
  const rank = rankOf(ranks,skill.id);
  return rank > 0 && ![...skills.values()].some(other =>
    other.prerequisite?.[0] === skill.id && rankOf(ranks,other.id) > 0 && rank <= other.prerequisite[1]);
}
