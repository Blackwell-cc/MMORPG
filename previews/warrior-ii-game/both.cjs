// Launch both local game rooms in one terminal. Stop only children started here.
const {spawn} = require('node:child_process')
const {resolve} = require('node:path')
const rooms = ['berserker','lionKnight'].map(style =>
  spawn(process.execPath, ['--import','tsx','previews/warrior-ii-game/start.mts',style], {
    cwd: resolve(__dirname,'../..'), stdio:'inherit', windowsHide:true
  })
)
function stop(){
  for (const room of rooms) if (room.exitCode===null && !room.killed) room.kill()
}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)
for (const room of rooms) room.once('exit',code=>{
  if (code) process.exitCode=code
})
