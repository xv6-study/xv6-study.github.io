import {previews} from './file-previews.js'
import {blocks} from './blocks-data.js'
import {icon} from './icons.js'
import {esc} from './steps.js'

// Keep the original lesson links, but scope each File to its own source ranges.
const lessons={
 'kernel/tty/console.c':'tty','kernel/trap/trap.c':'interrupt','kernel/fs/file.c':'files',
 'kernel/proc/proc.c':'process','kernel/boot/main.c':'core','user/init.c':'init',
 'user/sh.c':'shell','user/ulib.c':'ulib','user/usys.pl':'stub','user/ttydemo.c':'demo',
 'mkfs/mkfs.c':'mkfs',Makefile:'build','DESIGN.md':'docs'
}
const topics={
 arch:'RISC-V',boot:'Boot',drivers:'Device Drivers',fs:'File System',lib:'Library',
 lock:'Locks',mm:'Memory',proc:'Processes',trap:'Traps & System Calls',tty:'TTY Layer'
}
const files=Object.keys(previews)
const group=prefix=>files.filter(path=>path.startsWith(prefix))
export function fileRefs(path){
 const preview=previews[path]
 if(preview!==null)return [[path,1,preview.split('\n').length]]
 const lesson=lessons[path]
 const refs=(lesson?[blocks[lesson]]:Object.values(blocks)).flatMap(b=>b.refs).filter(([p])=>p===path)
 return refs.filter(([,a,b],i)=>refs.findIndex(([,x,y])=>x===a&&y===b)===i)
}
function file(path){
 const name=path.split('/').pop()
 const unit=lessons[path]?' data-unit="'+lessons[path]+'"':''
 return `<button class="unit fileRow" data-file="${esc(path)}"${unit} title="${esc(path)}">${icon('code',16)}<strong>${esc(name)}</strong></button>`
}
function folder(prefix){
 const paths=group(prefix)
 const name=prefix.split('/').at(-2)
 const dirs=new Set(),children=[]
 for(const path of paths){
  const rest=path.slice(prefix.length)
  if(!rest.includes('/'))children.push(file(path))
  else dirs.add(prefix+rest.split('/')[0]+'/')
 }
 const main=name==='kernel'||name==='user'
 return `<div class="folderRow"><details class="sourceDir" data-dir="${prefix}">
  <summary>${icon('folder',18)}<strong>${name}/</strong><span>${topics[name]||''}</span><small>${paths.length}</small>${icon('down',16)}</summary>
  <div class="fileList">${[...dirs].map(dir=>folder(dir)).join('')}${children.join('')}</div>
 </details>
  ${main?`<button class="dirInfo" data-unit="${name}" aria-label="${name}/ · Info">${icon('detail',18)}</button>`:''}
 </div>`
}
export function sourceTree(){
 return `<div class="sourceTree">
  <div class="split"><div class="violet">${folder('kernel/')}</div><div class="green">${folder('user/')}</div></div>
  <div class="gold">${folder('mkfs/')}${folder('.github/')}</div>
  <div class="rootFiles sky">${files.filter(p=>!p.includes('/')).map(file).join('')}</div>
 </div>`
}
