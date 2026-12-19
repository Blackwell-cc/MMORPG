// G6.51 Field gear. Weights in basis points, conditional on this item winning.
// Script works from file:// in the equipment book and in Node tests.
(function(root){
  'use strict';
  const meadow='meadow-01',forest='hollowwood-01';
  const main=new Set(['weapon.tracker-sword','weapon.acorn-bow','weapon.leaf-staff']);
  const other=new Set(['hat.leather-cap','top.traveler-outfit','bottom.traveler-pants',
    'offhand.traveler-shield','offhand.tracker-shield','offhand.puffcap-book','ring.amber']);
  function weights(map,key){
    if(map===forest && key?.startsWith('hw-'))return [6000,2500,1500,0,0];
    if(map===meadow && main.has(key))return [5500,2500,2000,0,0];
    if(map===meadow && other.has(key))return [6500,2500,1000,0,0];
    throw new RangeError('Unknown field gear '+map+' '+key);
  }
  function probabilities(map,item){
    if(!item.slot)throw new RangeError('Equipment slot required');
    const [white,green,blue]=weights(map,item.catalogKey);
    return {common:white/10000,uncommon:green/10000,rare:blue/10000};
  }
  function create(rules){
    const engine=root.createGearQuality(rules);
    function check(map,item){
      if(!item?.slot||!Object.hasOwn(rules.slots,item.slot) || (item.mapId&&item.mapId!==map))
        throw new RangeError('Invalid field equipment');
      if(item.catalogKey==='ring.amber')throw new RangeError('Accessory equipment pending G7.14');
      return weights(map,item.catalogKey);
    }
    // Called once after the server identifies the winning definition. The caller
    // persists the output on that instance, never rolling again on equip.
    function roll(map,item,rng){
      const [white,green]=check(map,item);
      const value=rng();
      if(!(value>=0&&value<1))throw new RangeError('Invalid roll');
      const grade=value<white/10000?0:value<(white+green)/10000?1:2;
      return engine.preview(item,grade,rng);
    }
    function preview(map,item,grade,rng){
      check(map,item);
      if(![0,1,2].includes(grade))throw new RangeError('Grade unavailable');
      return engine.preview(item,grade,rng);
    }
    return {roll,preview};
  }
  root.FieldGrades={weights,probabilities,create};
})(globalThis);
