import assert from 'node:assert/strict'
import {snapshot,blank,bytes} from '../dist/model.js'
import {lesson} from '../dist/steps.js'
import {sources} from '../dist/sources.js'
let sim=blank(),n=0
function press(b,m='cooked'){
  let res
  for(let step=1;step<=8;step++){
    res=snapshot(sim,b,m,step)
    assert(res.s.r<=res.s.w && res.s.w<=res.s.e && res.s.e-res.s.r<=128)
    const out=lesson(res,sim,b,step)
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
console.log(n,'states checked, controls, Raw, Cooked, No-Echo, EOF, 128-byte wrap, references OK')
