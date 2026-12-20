import {previews} from './file-previews.js'
import {revision} from './sources.js'
import {fileProvenance,provenanceRevision} from './file-provenance.js'
import {blocks} from './blocks-data.js'
import {icon} from './icons.js'
import {esc} from './steps.js'

// Keep the original lesson links, but scope each File to its own source ranges.
const lessons={
 'kernel/console.c':'tty','kernel/trap.c':'interrupt','kernel/file.c':'files',
 'kernel/proc.c':'process','kernel/main.c':'core','user/init.c':'init',
 'user/sh.c':'shell','user/ulib.c':'ulib','user/usys.pl':'stub','user/ttydemo.c':'demo',
 'mkfs/mkfs.c':'mkfs',Makefile:'build','DESIGN.md':'docs'
}
const topics={
 arch:'RISC-V',boot:'Boot',drivers:'Device Drivers',fs:'File System',lib:'Library',
 lock:'Locks',mm:'Memory',proc:'Processes',trap:'Traps & System Calls',tty:'TTY Layer'
}
const files=Object.keys(previews)
// Resolve both shareable file URLs and older lesson links such as /ma-nguon/tty.
export function fileTarget(target){
 const path=target.startsWith('file/')?target.slice(5):files.find(p=>lessons[p]===target)
 if(Object.hasOwn(previews,path))return {path,id:lessons[path]}
}
const group=prefix=>files.filter(path=>path.startsWith(prefix))
export function fileRefs(path){
 const preview=previews[path]
 if(preview!==null)return [[path,1,preview.split('\n').length]]
 const lesson=lessons[path]
 const refs=(lesson?[blocks[lesson]]:Object.values(blocks)).flatMap(b=>b.refs).filter(([p])=>p===path)
 return refs.filter(([,a,b],i)=>refs.findIndex(([,x,y])=>x===a&&y===b)===i)
}
const sourceStatus=revision===provenanceRevision?fileProvenance:{}
const labels={added:['Mới','New'],modified:['Mở rộng','Extended'],neutral:['Giữ nguyên','Unchanged']}
function originBadge(status,en){
 return `<small class="fileOriginBadge" data-origin="${status}">${labels[status][en?1:0]}</small>`
}
export function originLabel(status,en){return labels[status][en?1:0]}
export function pathOrigin(path){return Object.hasOwn(sourceStatus,path)?sourceStatus[path]:null}
export function originLegend(en){
 return revision===provenanceRevision?`<div class="fileOriginLegend" aria-label="${en?'File provenance':'Phân loại file so với xv6 gốc'}">${Object.keys(labels).map(status=>originBadge(status,en)).join('')}</div>`:''
}
function file(path,en){
 const name=path.split('/').pop()
 const unit=lessons[path]?' data-unit="'+lessons[path]+'"':''
 const status=pathOrigin(path)
 return `<a class="fileRow" href="#so-do/ma-nguon/file/${esc(path)}" target="_blank" rel="noopener" data-file="${esc(path)}"${unit} title="${esc(path)} · ${en?'Open in new tab':'Mở trong tab mới'}">${icon('file',15)}<strong>${esc(name)}</strong>${status?originBadge(status,en):''}<span class="sr">${en?'Open in new tab':'Mở trong tab mới'}</span></a>`
}
// These are display groups only. All Git paths stay directly under user/.
const userGroups={
 'Shell':['init.c','sh.c'],
 'TTY':['ttydemo.c'],
 'Job Control':['counter.c','kill.c','spin.c'],
 'Text Utilities':['cat.c','echo.c','grep.c','wc.c'],
 'File System':['ln.c','ls.c','mkdir.c','rm.c','sync.c'],
 'User Library':['printf.c','ulib.c','umalloc.c','user.h'],
 'Build':['user.ld','usys.pl'],
 'Tests':['dorphan.c','forktest.c','forphan.c','grind.c','logstress.c','stressfs.c','usertests.c','zombie.c']
}
function branch(name,count,content,prefix){
 const main=prefix==='kernel/'||prefix==='user/'
 const attr=prefix?`data-dir="${prefix}"`:`data-user-group="${name}"`
 return `<div class="folderRow"><details class="sourceDir" ${attr}>
  <summary>${icon('folder',18)}<strong>${name}${prefix?'/':''}</strong><span>${topics[name]||''}</span><small>${count}</small>${icon('down',16)}</summary>
  <div class="fileList">${content}</div>
 </details>
  ${main?`<button class="dirInfo" data-unit="${name}" aria-label="${name}/ · Info">${icon('detail',18)}</button>`:''}
 </div>`
}
function userFolder(en){
 const paths=group('user/')
 const remaining=new Set(paths)
 const groups=Object.entries(userGroups).map(([label,names])=>{
  const items=names.map(name=>'user/'+name).filter(path=>remaining.has(path))
  for(const path of items)remaining.delete(path)
  return items.length?branch(label,items.length,items.map(path=>file(path,en)).join('')):''
 })
 const heading=`<div class="groupHint">${en?'Grouped by function':'Nhóm theo chức năng'}</div>`
 return branch('user',paths.length,heading+groups.join('')+[...remaining].map(path=>file(path,en)).join(''),'user/')
}
function folder(prefix,en){
 const paths=group(prefix)
 const dirs=new Set(),children=[]
 for(const path of paths){
  const rest=path.slice(prefix.length)
  if(!rest.includes('/'))children.push(file(path,en))
  else dirs.add(prefix+rest.split('/')[0]+'/')
 }
 const contents=[...dirs].map(path=>folder(path,en)).join('')+children.join('')
 return branch(prefix.split('/').at(-2),paths.length,contents,prefix)
}
export function sourceTree(en=false){
 return `<div class="sourceTree">
  ${originLegend(en)}
  <div class="split"><div class="violet">${folder('kernel/',en)}</div><div class="green">${userFolder(en)}</div></div>
  <div class="split gold">${folder('mkfs/',en)}${folder('.github/',en)}</div>
  <div class="rootLabel">${en?'Files at repository root':'File ở thư mục gốc'}</div>
  <div class="rootFiles sky">${files.filter(p=>!p.includes('/')).map(path=>file(path,en)).join('')}</div>
 </div>`
}
