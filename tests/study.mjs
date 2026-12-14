import assert from 'node:assert/strict'
import {lessons,markdown} from '../dist/roadmap.js'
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
const done=Array(8).fill(false)
for(let i=0;i<=8;i++){
 const md=markdown(done)
 assert(!md.includes('undefined'))
 assert.equal((md.match(/^- \[x\]/gm)||[]).length,i)
 assert(md.includes(i+'/8 bước'))
 done[i]=true
}
console.log('OK:',count,'diagram nodes;',all.size,'unique blocks;',refs,'source ranges; 8 lessons, all links and checklists.')

import {diagrams} from '../dist/maps.js'
import {english} from '../dist/english.js'
import {termsEn} from '../dist/learn.js'
const en=diagrams('en')
const units=html=>Array.from(html.matchAll(/data-unit="([^"]+)"/g),m=>m[1])
for(const [view,html] of Object.entries(en)){
 assert.deepEqual(units(html),units(drawingsByView[view]))
 assert(!/undefined|[À-ỹ]/.test(html))
 assert.equal((html.match(/class="arrow /g)||[]).length,{'ma-nguon':1,'kien-truc':5,'kernel':0,'tty':0,'tty-functions':0,'user-space':3}[view])
}
assert.match(en['kien-truc'],/ecall to kernel.*arrow down.*arrow up.*sret to user/)
for(const id of all){
 assert.equal(english[id].length,3)
 assert(english[id].every(str=>str.length>0))
}
assert.equal(termsEn.length,13)
console.log('OK: both languages, 13 English glossary entries and diagram arrows.')

import {branches,functions as ttyFunctions} from '../dist/tty-functions.js'
assert.deepEqual(branches.map(b=>b[3].length),[3,2,2])
const tree=units(en['tty-functions'])
assert.deepEqual(tree,['ttyPurpose',...branches.flatMap(([group,,,children])=>[group,...children])])
assert.equal(tree.length,11)
for(const id of tree){
 const item=ttyFunctions[id]
 assert(units(en.tty).includes(item.peer),id)
 for(const lang of ['en','vi'])assert(diagrams(lang)['tty-functions'].includes(item[lang][0]))
}
console.log('OK: three functional groups, seven functions and all console.c links.')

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
console.log(scenarios,'glossary diagram states in both languages, source diagram links OK')
