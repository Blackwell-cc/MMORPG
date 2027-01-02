const fs=require('fs'),path=require('path')
const root=process.env.KEEPER_GAME??"D:/upclass-wt/soul-crown-gift"
for(const k of ['art','coord','previews','data']){const src=path.join(root,k),p=path.resolve('.local',k);if(!fs.existsSync(p))fs.symlinkSync(src,p,'junction')}
