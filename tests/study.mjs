import assert from 'node:assert/strict'
import {lessons,markdown,stages,total,route,resolveLesson} from '../dist/roadmap.js'
import {reading,reportFile} from '../dist/report.js'
import {blocks} from '../dist/blocks-data.js'
import {drawingsByView,views} from '../dist/maps.js'
import {excerpt} from '../dist/study.js'
import {readFileSync} from 'node:fs'
const page=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
assert(!page.includes('laptop'))
assert(page.includes('data-page="road"'))
let refs=0,count=0
const all=new Set()
assert.equal(Object.keys(views).length,6)
for(const [id,html] of Object.entries(drawingsByView)){
 const list=[...html.matchAll(/data-unit="([^"]+)"/g)].map(x=>x[1])
 assert(list.includes(views[id][2]))
 assert.equal(list.length,new Set(list).size)
 assert(!html.includes('undefined'))
 for(const code of list){assert(blocks[code]);all.add(code);count++}
}
for(const [id,b] of Object.entries(blocks)){
 assert(all.has(id))
 for(const r of b.refs){
   const s=excerpt(r)
   assert.equal(s.length,r[2]-r[1]+1)
   assert(s.every(x=>typeof x==='string'),r.join(':'))
   assert(s.join('').trim().length,r.join(':'))
   refs++
 }
}
assert.equal(lessons.length,8)
for(const t of lessons){
 for(const target of [t.loc,t.more]){
  const [v,id]=target.split('/')
  assert(drawingsByView[v].includes('data-unit="'+id+'"'),target)
 }
 assert(t.read&&t.check&&t.test&&t.q)
}
assert.deepEqual(stages.map(s=>s.items.length),[5,7,3,8,8,5])
assert.equal(total,36)
const checks=stages.map(stage=>stage.items.map(()=>false))
const answers=lessons.map(()=>false)
let completed=0
for(const [s,stage] of stages.entries()){
 for(const [i,item] of stage.items.entries()){
  assert.deepEqual(resolveLesson(...route(s,i).split('/').slice(1)),[s,i])
  const md=markdown(checks,answers)
  assert(!/undefined|Ôn bảo vệ/.test(md))
  assert.equal((md.match(/^- \[x\]/gm)||[]).length,completed)
  assert(md.includes(completed+'/'+total+' bài'))
  assert(md.includes(route(s,i)))
  assert.equal((md.match(/^## [1-6]\. /gm)||[]).length,6)
  assert.equal(md.match(/Chỗ cần đọc · Báo cáo cuối kỳ/g).length,total)
  assert(md.includes(reportFile)&&!md.includes('project_theory.pdf'))
  const refs=reading(item)
  assert(refs.length&&refs.every(({page,label})=>page>=6&&page<=22&&md.includes(label+' (tr. '+page+')')))
  if(s===4)assert.match(refs[0].label,/^5\.2 · Hình/)
  if(s===5){
   assert.deepEqual(refs[0],{label:'6.2 · Hạn chế',page:21})
   for(const text of [item.question,item.answer,item.follow,item.hint])assert(text&&md.includes(text))
  }
  if(s===0)assert(item.terms.length>=3&&item.answer)
  if(s===3||s===4)assert.equal(item.topic,i)
  checks[s][i]=true
  completed++
 }
}
for(let i=0;i<8;i++){
 const [s,j]=resolveLesson(String(i),'0')
 assert.equal(stages[s].items[j].topic,i)
 assert.deepEqual(resolveLesson(String(i),'1'),[3,i])
 for(const part of ['2','3'])assert.deepEqual(resolveLesson(String(i),part),[4,i])
}
const manifest=JSON.parse(readFileSync(new URL('../dist/manifest.webmanifest',import.meta.url)))
assert.equal(manifest.display,'standalone')
assert.equal(manifest.orientation,'any')
assert.match(page,/viewport-fit=cover/)
for(const size of [180,192,512]){
 const file='icon-white-'+size+'.png'
 const bytes=readFileSync(new URL('../dist/'+file,import.meta.url))
 assert.equal(bytes.readUInt32BE(16),size)
 assert.equal(bytes.readUInt32BE(20),size)
 assert(size===180?page.includes(file):manifest.icons.some(icon=>icon.src===file))
}
console.log('OK:',count,'diagram nodes;',all.size,'unique blocks;',refs,'source ranges; 6 stages, 36 lessons, checklists and icons.')

import {diagrams} from '../dist/maps.js'
import {english} from '../dist/english.js'
import {termsEn} from '../dist/learn.js'
const en=diagrams('en')
const units=html=>Array.from(html.matchAll(/data-unit="([^"]+)"/g),m=>m[1])
for(const [view,html] of Object.entries(en)){
 assert.deepEqual(units(html),units(drawingsByView[view]))
 assert(!/undefined|[À-ỹ]/.test(html))
 assert.equal((html.match(/class="arrow /g)||[]).length,{'ma-nguon':1,'kien-truc':6,'kernel':0,'tty':0,'tty-functions':0,'user-space':3}[view])
}
assert.match(en['kien-truc'],/ecall to kernel.*arrow down.*arrow up.*sret to user/)
for(const id of all){
 assert.equal(english[id].length,3)
 assert(english[id].every(str=>str.length>0))
}
assert.equal(termsEn.length,14)
console.log('OK: both languages, 14 English glossary entries and diagram arrows.')

import {branches,functions as ttyFunctions} from '../dist/tty-functions.js'
assert.deepEqual(branches.map(b=>b[3].length),[2,2,2])
const tree=units(en['tty-functions'])
assert.equal(branches[0][3].join(','),'ttyIO,lineRules')
assert.deepEqual(tree,['ttyPurpose',...branches.flatMap(([group,,,children])=>[group,...children])])
assert.equal(tree.length,10)
for(const id of tree){
 const item=ttyFunctions[id]
 for(const [peer] of item.peers??[[item.peer]])assert(units(en.tty).includes(peer),id)
 const title={ttyIO:'Input/Output',multiTTY:'Multi-TTY',ttyJobs:'Job Control &amp; Signals'}[id]??item.en[0]
 for(const lang of ['en','vi'])assert(diagrams(lang)['tty-functions'].includes('<strong>'+title+'</strong>'))
}
console.log('OK: three functional groups, six responsibility cards and all console.c links.')

import {termDiagrams,diagramFigure} from '../dist/term-diagrams.js'
const examples=termDiagrams('vi')
const translated=termDiagrams('en')
assert.equal(Object.keys(examples).length,termsEn.length)
let scenarios=0
for(const [id,diagram] of Object.entries(examples)){
 const [view,unit]=diagram.target.split('/')
 assert(drawingsByView[view].includes('data-unit="'+unit+'"'),diagram.target)
 assert.equal(translated[id].options.length,diagram.options.length)
 for(const langDiagram of [diagram,translated[id]]){
  const states=new Set()
  for(const i of langDiagram.options.keys()){
   const figure=diagramFigure(id,langDiagram,i)
   assert.doesNotMatch(figure,/undefined|NaN|\[object Object\]/)
   assert.equal(figure.match(/aria-pressed="true"/g).length,1)
   assert(figure.includes('data-stage-index="'+i+'" aria-pressed="true"'))
   if(langDiagram===translated[id])assert.doesNotMatch(figure,/[À-ỹ]/)
   states.add(langDiagram.draw(i))
   scenarios++
  }
  assert.equal(states.size,langDiagram.options.length,id)
 }
}
assert(!examples.irq.draw(1).includes('PLIC'))
assert.match(examples.discipline.draw(2),/SIGINT/)
assert.match(examples.fg.draw(1),/SIGTTIN/)
assert.match(examples.privilege.draw(0),/M-mode.*mret.*S-mode/s)
assert.match(examples.privilege.draw(1),/U-mode.*ecall.*S-mode/s)
assert.match(examples.privilege.draw(2),/S-mode.*sret.*U-mode/s)
console.log(scenarios,'glossary diagram states in both languages, source diagram links OK')

import {previews} from '../dist/file-previews.js'
import {fileRefs} from '../dist/source-tree.js'
import {kernelDirs} from '../dist/paths.js'
const files=[...drawingsByView['ma-nguon'].matchAll(/data-file="([^"]+)"/g)].map(m=>m[1])
assert.equal(files.length,91)
assert.deepEqual(files.slice().sort(),Object.keys(previews).sort())
assert.deepEqual(kernelDirs,{})
const kernelFiles=files.filter(p=>p.startsWith('kernel/'))
assert.equal(kernelFiles.length,48)
assert(kernelFiles.every(path=>/^kernel\/[^/]+$/.test(path)))
for(const name of ['defs.h','param.h','types.h','console.c','termios.h','uart.c','trap.c']){
 assert(kernelFiles.includes('kernel/'+name),name)
}
// Every kernel File belongs to a group, and each note links to a real block.
// The levels follow Architecture: TTY Layer and Device Drivers are inside I/O Management.
for(const html of [drawingsByView['ma-nguon'],en['ma-nguon']]){
 const kernelTree=html.slice(html.indexOf('data-dir="kernel/"'),html.indexOf('data-dir="user/"'))
 const nesting=[],open=[],placed=[]
 for(const [tag,name,path] of kernelTree.matchAll(/<details[^>]*?(?:data-kernel-group="([^"]+)"[^>]*)?>|<\/details>|data-file="([^"]+)"/g)){
  if(path){assert(open.length,'ungrouped '+path);placed.push(path)}
  else if(tag==='</details>')open.pop()
  else if(name){nesting.push([...open,name].join(' > '));open.push(name)}
 }
 assert.deepEqual(nesting,['I/O Management','I/O Management > TTY Layer','I/O Management > Device Drivers',
  'Processes &amp; Signals','Traps &amp; System Calls','File System','Memory',
  'Shared Components','Shared Components > Locks','Shared Components > RISC-V',
  'Shared Components > Kernel Library','Shared Components > Common Headers','Boot'])
 assert.equal(placed.length,48)
 const links=[...kernelTree.matchAll(/#so-do\/kien-truc\/(\w+)/g)].map(m=>m[1])
 assert.deepEqual(links,['tty','drivers','process','syscall','files','memory','shared','core'])
 for(const id of links)assert(drawingsByView['kien-truc'].includes('data-unit="'+id+'"'),id)
}
assert.equal(files.filter(p=>/^user\/[^/]+$/.test(p)).length,29)
for(const path of files){
 const refs=fileRefs(path)
 assert(refs.length,path)
 for(const ref of refs){
  assert.equal(ref[0],path)
  const lines=excerpt(ref)
  assert(lines.every(l=>typeof l==='string')&&lines.join('').trim(),path)
 }
}
