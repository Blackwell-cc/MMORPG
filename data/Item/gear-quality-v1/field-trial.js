// Owner accepted G7.24 for the field playtest. Keep the historical comparison intact.
(function (root) {
  const {items,rules}=root.GearBook;
  const field=Object.fromEntries(root.Pacing.derive(root.LevelRoute).flatMap(r=>r.gear.map(g=>[
    g.key,{chance:g.base,grades:root.FieldGrades.weights(r.map,g.key),map:r.map}
  ])));
  const trialRules={...rules,field,relicWeights:root.FieldGrades.weights('hollowwood-01','hw-gate-lantern')};
  const catalog=items.map(a=>({...a,chance:field[a.catalogKey]?.chance??a.chance}));
  function forest(book){
    const economy=root.HollowLoot.economy;
    for(const m of book.monsters){
      for(const r of m.drops){
        const rate=field[r.catalogKey];
        if(!rate)continue;
        r.chance=rate.chance;
        const sources=book.catalog[r.catalogKey].sources;
        if(sources.length!==1)throw Error('Check source for '+r.catalogKey);
        sources[0].chance=r.chance;
      }
      const ev=economy(m.drops);
      m.per100=ev.expected*100;
      m.perMin=ev.expected*60/m.seconds;
      m.empty=ev.empty*100;
    }
    const sword=items.find(a=>a.catalogKey==='weapon.tracker-sword');
    const old=root.LevelRoute.rows.flatMap(r=>r.gear).find(g=>g.key===sword.catalogKey);
    book.baseline+=100*(field[sword.catalogKey].chance-old.base)*old.sell;
  }
  root.FieldTrial={rules:trialRules,items:catalog,forest};
})(globalThis);
