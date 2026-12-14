import assert from 'node:assert/strict'
import {snapshot,blank,traceFor} from '../dist/model.js'
import {lesson} from '../dist/steps.js'
import {registerGroup} from '../dist/registers.js'
import {sources} from '../dist/sources.js'
const eq=assert.deepEqual
const feed=(str,mode='cooked')=>[...str].reduce((s,c)=>snapshot(s,c.charCodeAt(0),mode,14).s,blank())
const abc=feed('abc')
const read=snapshot(abc,13,'cooked',8)
eq(read.program.end,14)
eq(traceFor(read.tx,14).slice(-7),[8,9,10,11,12,13,14])
for(const mode of ['cooked','noecho','raw']){
 const prior=mode==='raw'?blank():feed('abc',mode)
 const b=mode==='raw'?97:13
 for(let step=8;step<=14;step++){
  const f=snapshot(prior,b,mode,step)
  const view=lesson(f,prior,b,step)
  assert(view.title&&view.body&&view.facts.length)
  for(const [p,a,z,h,j] of view.refs){
   const l=sources[p].split('\n')
   assert(a<=h&&h<=j&&j<=z&&z<=l.length&&l[h-1].trim(),[p,a,z,h,j].join(' '))
  }
  if(step<14)eq(f.s.screen,mode==='cooked'?'abc\n':'')
  eq(f.s.ink.length,f.s.screen.length)
 }
}
eq(feed('abc\r').screen,'abc\nread() returned 4 bytes: abc\n')
eq(feed('abc\r','noecho').screen,'\nyou typed 3 characters (not shown)\n')
eq(feed('a','raw').screen,"key 'a' = 97\n")
eq(feed('a\r','raw').screen,"key 'a' = 97\nkey ^M = 13\n")
eq(feed('q','raw').ended,true)
eq(feed('q\r').screen,'q\n')
eq(feed('q\r').ended,true)
eq(feed('\x04').ended,true)
eq(feed('a\rb\x7f').screen,'a\nread() returned 2 bytes: a\n')
eq(feed('abc\r','noecho').ended,true)
eq(feed('x'.repeat(70)+'\r','noecho').screen,'\nyou typed 63 characters (not shown)\n')
assert.match(registerGroup('gpr',13,abc,'cooked',10).title,/write/)
eq(registerGroup('gpr',13,abc,'cooked',10).rows.map(r=>r.value),['16','1','obuf',String(read.program.text.length)])
eq(registerGroup('uart',13,abc,'cooked',13).rows[1].value,'0x72')
eq(registerGroup('uart',13,abc,'cooked',6).rows[1].value,'0x0A')
eq(abc.screen,'abc')
console.log('OK: ttydemo, write, THR, terminal colors, source links, exit and replay')
