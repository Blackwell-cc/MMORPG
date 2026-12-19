// Pure rolls shared by the offline book and server-side tests. The caller supplies RNG.
(function (root) {
  'use strict';
  function create(rules) {
    const {grades,affixes,slots,bands,version}=rules;
    const check=(ok,why)=>{if(!ok) throw new RangeError(why)};
    function weights(w){
      check(w.length===5 && w.every(n=>Number.isInteger(n)&&n>=0) &&
        w.reduce((a,b)=>a+b,0)===10000,'Invalid grade table');
      return w;
    }
    function pick(w,rng){
      const n=rng();
      check(n>=0&&n<1,'Random draw outside [0,1)');
      let k=Math.floor(n*w.reduce((a,b)=>a+b,0));
      for(let i=0;i<w.length;i++)if((k-=w[i])<0)return i;
      throw new RangeError('Empty distribution');
    }
    function table(item,source){
      const configured=rules.maps[source.mapId]?.entry;
      check(configured===undefined||source.entry===undefined||source.entry===configured,'Conflicting map level');
      const entry=configured??source.entry;
      check(Number.isInteger(entry)&&entry>=1,'Missing map entry level');
      const band=bands.filter(b=>b.entry<=entry).at(-1);
      check(['normal','boss','dungeon','rareMonster'].includes(source.kind),'Unknown source');
      if(source.kind==='normal' && rules.field && source.mapId==='hollowwood-01')
        return weights(root.FieldGrades.weights(source.mapId,item.catalogKey));
      if(source.mapId==='hollowwood-01' && rules.relics.includes(item.catalogKey))
        return weights(rules.relicWeights.slice());
      const trial=rules.field?.[item.catalogKey];
      if(source.kind==='normal' && trial && trial.map===source.mapId)
        return weights(trial.grades.slice());
      const w=band[source.kind==='normal'?'normal':'special'].slice();
      // An item with no registered legendary effect cannot become legendary.
      if(!item.uniqueEffect){w[3]+=w[4];w[4]=0}
      return weights(w);
    }
    function scale(level){
      check(Number.isInteger(level)&&level>0,'Invalid equipment level');
      return level>=40?2:level>=15?1.5:level>=10?1.25:1;
    }
    function make(item,grade,rng){
      const g=grades[grade],factor=scale(item.minLevel);
      check(g && Object.hasOwn(slots,item.slot) && item.catalogKey,'Invalid equipment');
      check(!g.unique||item.uniqueEffect,'Legendary effect required');
      // Bow occupies the left hand but receives the attack option pool.
      const isBow=item.kind==='bow'||item.catalogKey==='weapon.acorn-bow';
      const pool=Object.entries(slots[isBow?'right-hand':item.slot]);
      const options=[];
      for(let i=0;i<g.rows;i++){
        const index=pick(pool.map(x=>x[1]),rng);
        const [[id]]=pool.splice(index,1);
        const strength=pick(rules.strength,rng);
        const value=Math.round(affixes[id].values[strength]*factor);
        options.push({id,strength,value});
      }
      return {version,catalogKey:item.catalogKey,slot:item.slot,minLevel:item.minLevel,
        grade:g.key,options,uniqueEffect:g.unique?item.uniqueEffect:null};
    }
    function roll(item,source,rng){
      return make(item,pick(table(item,source),rng),rng);
    }
    // Apply only to the authoritative equipped list. Never include inventory copies.
    function totals(equipped){
      const used=new Set(),sum={};
      for(const copy of equipped){
        check(!used.has(copy.slot),'Occupied slot');used.add(copy.slot);
        for(const {id,value} of copy.options){
          check(Object.hasOwn(affixes,id)&&Number.isInteger(value)&&value>0,'Invalid option');
          sum[id]=Math.min((sum[id]||0)+value,rules.caps[id]);
        }
      }
      return sum;
    }
    return {table,roll,totals,scale,preview:make};
  }
  root.createGearQuality=create;
})(globalThis);
