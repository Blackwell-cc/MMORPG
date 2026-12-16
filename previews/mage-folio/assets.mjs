import {loadImage,img,project} from './io.mjs'
export const files={range:'range.webp',field:'field.webp',leaf:'leaf.png'}
export const backdrop=project+'art/proposals/mage-prism/'
for(const [key,f] of Object.entries(files))img[key]=await loadImage(backdrop+f)
