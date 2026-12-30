import {D2Shop} from "../../packages/client/src/ui/shop-d2.ts";
import {openQuestOffer} from "../../packages/client/src/ui/quest-offer.ts";
import {storyOffer} from "../../packages/client/src/logic/quest-offer.ts";
import {FORGE_TUTORIAL_ID} from "../../packages/shared/src/data/forge-tutorial.ts";
import {ITEM_TYPES} from "../../packages/shared/src/data/items.ts";
import {setCoverUp,needWindowPictures} from "../../packages/client/src/art/ui/board-picture.ts";
import "../../packages/client/src/ui/mobile.css";
import {initTouchUi} from "../../packages/client/src/ui/touch-ui.ts";
const params=new URLSearchParams(location.search);initTouchUi();
const host=document.querySelector<HTMLElement>("#host")!,sent:any[]=[];
const stacks=[{stackId:"sword",itemTypeId:params.get("gear")==="cv-crystal-longsword"?"cv-crystal-longsword":"weapon.training-sword",qty:1},{stackId:"ore",itemTypeId:"cv-geode-crab-material",qty:1},
 {stackId:"common-a",itemTypeId:"hw-thorn-chestnut-material",qty:3},{stackId:"common-b",itemTypeId:"hw-longwing-hornet-material",qty:5},
 {stackId:"locked",itemTypeId:"hw-thorn-chestnut-material",qty:30,locked:true},{stackId:"coins",itemTypeId:"currency.coin",qty:100}];
const shop=new D2Shop(host,{nameOf:id=>ITEM_TYPES[id]!.name,maxStack:id=>ITEM_TYPES[id]!.maxStack,notice:()=>{}});
shop.setActions({forge:(stackId,level)=>{sent.push({stackId,level});return true;},sellCart:()=>false,buyback:()=>false,lock:()=>false});
const snapshot={npcId:"smith",title:"บรอน",npcName:"บรอน",offers:[],stock:[{itemTypeId:"weapon.training-sword",price:60}],pending:false,canForge:true,forgeBag:{stacks,equipped:[]}};
function openShop(){shop.setBag(stacks.filter(s=>s.itemTypeId!=="currency.coin").map(s=>({...s,name:ITEM_TYPES[s.itemTypeId]!.name})),100);shop.openShop(snapshot);setCoverUp(false);needWindowPictures();}
let modal:HTMLDialogElement|undefined;
function offer(ready=false){shop.close();modal?.close();modal?.remove();modal=openQuestOffer(host,storyOffer(FORGE_TUTORIAL_ID)!,()=>sent.push({quest:ready?"submit":"accept"}),()=>{modal?.close();modal?.remove();modal=undefined;},ready?"ส่งเควส":"รับเควส");return modal;}
Object.assign(window,{qa:{openShop,offer,get sent(){return sent;},get stacks(){return stacks;}}});
if(params.get("view")==="offer")offer();else if(params.get("view")==="submit")offer(true);else openShop();
