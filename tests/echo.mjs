import assert from 'node:assert/strict'
import {blank,bytes,snapshot,traceFor} from '../dist/model.js'
import {lesson} from '../dist/steps.js'
import {sources} from '../dist/sources.js'
const eq=assert.deepEqual
const cooked=(p,b,step=8,phase)=>snapshot(p,b,'cooked',step,phase)
const start=blank()
const a=cooked(start,97)
eq(traceFor(a.tx),[1,2,3,4,'trap',5,6,'tx','display',7,8])
for(const [phase,sent,text] of [['tty',false,''],['tx',true,''],['display',true,'a']]){
  const part=cooked(start,97,6,phase)
  eq([part.sent,part.s.screen,bytes(part.s),part.results],[sent,text,[],[]])
  for(const [file,from,to,h,j] of lesson(part,start,97,6).refs){
    assert(from<=h&&h<=j&&j<=to&&to<=sources[file].split('\n').length)
  }
}
eq(cooked(start,97,7).s.screen,'a')
eq(a.tx,[97])
eq(bytes(a.s),[97])
eq(a.results,[])
eq(cooked(a.s,13).tx,[10])
eq(cooked(a.s,13).s.screen,'a\n')
eq(cooked(a.s,13).results,[[97,10]])
eq(cooked(start,127).tx,[])
const ab=cooked(a.s,98).s
eq(cooked(ab,127).tx,[8,32,8])
eq(cooked(ab,127).s.screen,'a')
for(const byte of [21,23]){
  eq(cooked(ab,byte).tx,[8,32,8,8,32,8])
  eq(cooked(ab,byte).s.screen,'')
}
eq(cooked(ab,4).tx,[4])
eq(cooked(ab,4).results,[[97,98],[]])
for(const mode of ['noecho','raw']){
  const out=snapshot(start,97,mode,8)
  eq(traceFor(out.tx),[1,2,3,4,'trap',5,6,7,8])
  eq(out.s.screen,'')
  eq(out.results,mode==='raw'?[[97]]:[])
  eq(snapshot(out.s,13,mode,8).results,mode==='raw'?[[13]]:[[97,10]])
}
eq(start,blank())
console.log('OK: TTY, TX, Terminal, input, read, editing, EOF, Raw and No-Echo')
