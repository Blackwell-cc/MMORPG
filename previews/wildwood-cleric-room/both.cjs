// Single command, two independent local playtest rooms.
const { spawn } = require('node:child_process');
const { resolve } = require('node:path');
if (process.env.UPCLASS_ENV === 'production') throw Error('Local playtest only');
const children = ['dawn', 'apostate'].map((style) =>
  spawn(process.execPath, ['--import', 'tsx', 'previews/wildwood-cleric-room/realm.mts', style], {
    cwd: resolve(__dirname, '../..'),
    stdio: 'inherit',
    windowsHide: true,
    env: {
      ...process.env,
      UPCLASS_PLAYTEST: '1',
      UPCLASS_CLERIC_II: style,
      VITE_UPCLASS_CLERIC: '1',
      UPCLASS_HOLLOWWOOD: '1',
      UPCLASS_PLUM_RIDGE: '1',
      UPCLASS_SUN_RUINS: '1',
      UPCLASS_WILDWOOD: '1',
    },
  }),
);
function stop() {
  for (const child of children) if (child.exitCode === null && !child.killed) child.kill();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
for (const child of children)
  child.once('exit', (code) => {
    if (code) {
      process.exitCode = code;
      stop();
    }
  });
