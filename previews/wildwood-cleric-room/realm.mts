import { wardrobe } from './wardrobe.mjs';
import { Encoder } from '@colyseus/schema';
import { fileURLToPath } from 'node:url';
import { createServer as vite } from 'vite';
import { createServer } from '../../packages/server/src/app.ts';
import { createDurableServices } from '../../packages/server/src/persistence/index.ts';
import { DEFAULT_SAVE_FILE } from '../../packages/server/src/persistence/durable-services.ts';
import {
  resolvePlaytestSaveFile,
  setPlaytest,
  withPlaytestStart,
} from '../../packages/server/src/playtest.ts';
import { applyServerSwitches, serverSwitchesFromEnv } from '../../packages/server/src/server-switches.ts';
import { clericII } from '@upclass/shared/data/cleric-ii.ts';
import { CLASS_KITS } from '@upclass/shared/data/items.ts';
import { configureEntry } from '../../packages/server/src/world/entry.ts';
import { configureFieldRoom } from '../../packages/server/src/rooms/config.ts';

const style = process.argv[2];
if (
  !clericII ||
  process.env.UPCLASS_CLERIC_II !== style ||
  process.env.UPCLASS_ENV === 'production' ||
  process.env.UPCLASS_PLAYTEST !== '1' ||
  !['dawn', 'apostate'].includes(style ?? '')
)
  throw Error('Use both.cjs for local playtests');
const path = (file: string) => fileURLToPath(new URL('../../' + file, import.meta.url));
const host = '127.0.0.1',
  id = clericII.id,
  port = 2943 + id,
  web = 15673 + id;
const lab = path('previews/wildwood-cleric-room/').replaceAll('\\', '/');
const url = (n: number) =>
  'http://' +
  host +
  ':' +
  (15673 + n) +
  '/?cleric=1&map=wildwood-01&port=' +
  (2943 + n) +
  '&slot=' +
  (n ? 'apostate' : 'dawn');
// Full field snapshot exceeds the default 16 KiB on first join.
Encoder.BUFFER_SIZE = Math.max(Encoder.BUFFER_SIZE, 256 * 1024);
setPlaytest(true);
const switches = serverSwitchesFromEnv();
if (switches.accounts || switches.noviceEntry) throw Error('Test accounts only');
applyServerSwitches(switches);
const file = resolvePlaytestSaveFile(
  {
    ...process.env,
    UPCLASS_PLAYTEST_SAVE_FILE: path('packages/server/data/w01-wardrobe-v3-' + style + '.sqlite'),
  },
  DEFAULT_SAVE_FILE,
);
const set = wardrobe(style);
const services = withPlaytestStart(createDurableServices(file));
const save = new Proxy(services.save, {
  get(target, prop) {
    if (prop === 'loadOrCreatePlayer')
      return async (key: string, name: string) => {
        const player = await target.loadOrCreatePlayer(key, name);
        if (!key.startsWith('cleric:')) return player;
        const { playerId } = player,
          seed = 'c2-' + playerId;
        if (target.nameChoice && target.chooseName && !(await target.nameChoice(playerId)).chosen) {
          await target.chooseName({
            requestId: seed + '-name',
            playerId,
            name: (id ? 'Apostate' : 'Bishop') + playerId.replace(/[^a-zA-Z0-9]/g, '').slice(-4),
          });
        }
        // One-time kit, even if the player deliberately unequips it and reconnects.
        if (player.level < 20) {
          for (const [slot, itemTypeId] of [...CLASS_KITS.cleric!, ...Object.entries(set)] as [
            import('@upclass/shared').EquipSlot,
            string,
          ][]) {
            const requestId = seed + '-' + itemTypeId;
            if ((await target.getEquipped(playerId)).some((x) => x.itemTypeId === itemTypeId)) continue;
            await target.commitBuy({
              requestId,
              playerId,
              npcId: 'qa',
              itemTypeId,
              qty: 1,
              unitPrice: 0,
              bagRules: { maxBagStacks: 200, maxStackQty: 1, stackable: false, maxWeight: 100000 },
            });
            const stack = (await target.getInventory(playerId)).find((x) => x.itemTypeId === itemTypeId);
            if (!stack) throw Error('Failed to seed ' + itemTypeId);
            if (set[slot] === itemTypeId)
              await target.commitEquip({
                requestId: requestId + '-wear',
                playerId,
                stackId: stack.stackId,
                judge: () => slot,
                maxBagStacks: 200,
              });
          }
          await target.applyKillReward({
            rewardId: seed + '-start',
            playerId,
            expGained: 0,
            newLevel: 20,
            newExp: 0,
          });
        }
        return target.loadOrCreatePlayer(key, name);
      };
    const value = Reflect.get(target, prop, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});
configureFieldRoom({ hourlyBoss: false, nearMonsters: true });
configureEntry({ newCharacterMap: 'wildwood-01' });
const game = createServer({ ...services, save });
const client = await vite({
  root: path('packages/client'),
  cacheDir: path('node_modules/.vite-w01-local-fit-' + style),
  define: { __CLERIC_II_REALM__: JSON.stringify(style) },
  plugins: [
    {
      name: 'w01-wardrobe',
      enforce: 'pre',
      resolveId(source) {
        if (source === 'virtual:w01-kit') return lab + 'kit.mjs';
      },
      transform(source, file) {
        const modulePath = file.replaceAll('\\', '/');
        // Add only this room's five items to the actor's normal per-slot appearance codes.
        if (modulePath.endsWith('/logic/warrior-look.ts')) {
          const extra = Object.entries(set).map(([slot, id]) => ({
            slot,
            id,
            kind: slot === 'left-hand' ? 'spellbook' : slot === 'right-hand' ? 'staff' : slot,
          }));
          if (!source.includes('export const FOREST_GEAR = liveGear;'))
            throw Error('Appearance registry changed');
          return source.replace(
            'export const FOREST_GEAR = liveGear;',
            'export const FOREST_GEAR = [...liveGear,...' + JSON.stringify(extra) + '];',
          );
        }
        if (modulePath.endsWith('/ui/item-icon.ts')) {
          return source.replace(
            '  const pick = pickItemIcon(itemTypeId, size, prefer);',
            `  const draftIndex=${JSON.stringify(Object.values(set))}.indexOf(itemTypeId);
            if(draftIndex>=0){
              const node=el("i","ui-item "+className,parent);
              node.dataset.icon="art";
              node.setAttribute("aria-hidden","true");
              Object.assign(node.style,{width:size+"px",height:size+"px",backgroundImage:"url(/@fs/${path('coord/wildwood-monsters-v3/equipment-v1.png').replaceAll('\\', '/')})",backgroundSize:"500% 200%",backgroundPosition:(draftIndex*25)+"% ${id * 100}%"});
              return node;
            }
            const pick = pickItemIcon(itemTypeId, size, prefer);`,
          );
        }
        if (!file.replaceAll('\\', '/').endsWith('/cleric-ii/live.mjs')) return;
        if (!source.includes('import {createRig,scale}') || !source.includes('return {paint,drawPortrait'))
          throw Error('Cleric II renderer changed');
        return source
          .replace(
            "import {createRig,scale} from './rig.mjs'",
            "import {scale} from './rig.mjs'\nimport {createRig,loadSet} from 'virtual:w01-kit'",
          )
          .replace('return {hideStaff:!hasMain(bits)', 'return {bits,hideStaff:!hasMain(bits)')
          .replace('rig.outfit.body=!!(bits&OUTFIT_03.body)', 'rig.outfit.body=false')
          .replace('rig.pose(id),equipment(bits)', 'rig.pose(id),{...equipment(bits),portrait:true}')
          .replace('return {paint,drawPortrait', 'await loadSet(id); return {paint,drawPortrait');
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          if (!html.includes('/src/main.ts')) return html;
          return html.replace(
            '</body>',
            '<div id="w01-kit" data-other="' +
              url(1 - id) +
              '" data-style="' +
              style +
              '"></div><script type="module" src="/@fs/' +
              lab +
              'controls.mjs"></script></body>',
          );
        },
      },
    },
  ],
  server: {
    host,
    port: web,
    strictPort: true,
    fs: {
      allow: [
        path('art'),
        path('data'),
        path('previews'),
        path('coord/g1-13-hair'),
        path('packages'),
        path('node_modules'),
        lab,
        path('coord/wildwood-monsters-v3/fit'),
        path('coord/wildwood-monsters-v3/equipment-v1.png'),
      ],
    },
  },
});
game.onShutdown(async () => {
  await client.close();
  await services.save.close();
});
await game.listen(port, host);
await client.listen();
console.log(style, url(id));
