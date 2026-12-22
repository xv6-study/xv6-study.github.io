import assert from 'node:assert/strict'
import {snapshot,blank,bytes,literal} from '../dist/model.js'
import {lesson,nodes} from '../dist/steps.js'
import {sources} from '../dist/sources.js'
let sim=blank(),n=0
function press(b,m='cooked'){
  let res
  for(const id of nodes){
    const step=id==='trap'?4:id
    res=snapshot(sim,b,m,step,id==='trap'?id:'tty')
    assert(res.s.r<=res.s.w && res.s.w<=res.s.e && res.s.e-res.s.r<=128)
    const out=lesson(res,sim,b,step)
    assert.equal(out.values.length,nodes.length)
    for(const [path,a,z,h,j] of out.refs)assert(sources[path]&&a<=h&&h<=j&&j<=z&&z<=sources[path].split('\n').length,[path,a,z,h,j].join(' '))
    n++
  }
  sim=res.s
  return res
}
const eq=assert.deepEqual
eq(press(97).results,[])
assert.equal(sim.e,1);assert.equal(sim.w,0);assert.equal(sim.screen,'a')
press(98);press(127);eq(press(13).results,[[97,10]])
press(99);press(32);press(97);press(98);press(23);eq(bytes(sim),[99,32])
press(21);eq(bytes(sim),[]);eq(press(4).results,[[]])
press(97);eq(press(4).results,[[97],[]])
sim=blank()
for(const b of [32,97,13,127,4,23,21])eq(press(b,'raw').results,[[b]])
eq(sim.screen,'');eq(sim.r,7)
sim=blank();press(97,'noecho');eq(press(13,'noecho').results,[[97,10]]);eq(sim.screen,'')
sim=blank()
for(let i=0;i<127;i++)eq(press(97).results,[])
eq(press(98).results,[Array(127).fill(97),[98]])
eq(press(99).s.buf[0],99);eq(press(13).results,[[99,10]])
for(let b=32;b<127;b++)press(b)
// The CPU enters the trap with IRQ 10 still pending. devintr() then claims it.
const part=phase=>lesson(snapshot(blank(),97,'cooked',4,phase),blank(),97,4)
assert.equal(part('tty').values[2],'Pending 10')
assert.equal(part('trap').values[2],'Claim = 10')
assert.match(part('trap').body,/devintr\(\)/)
eq([97,13,10,127,3,39,92].map(literal),["'a'","'\\r'","'\\n'","'\\x7f'","C('C')","'\\''","'\\\\'"])
console.log(n,'states checked, controls, Raw, Cooked, No-Echo, EOF, 128-byte wrap, references OK')
