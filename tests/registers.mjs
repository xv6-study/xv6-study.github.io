import assert from 'node:assert/strict'
import {groups,registerGroup,registerTargets} from '../dist/registers.js'
import {sources} from '../dist/sources.js'
import {blank,snapshot,modes,hex} from '../dist/model.js'

const owners={
 uart:['RHR','THR','LSR','ISR','IER','FCR','LCR'],
 plic:['PLIC_PENDING','PLIC_PRIORITY','PLIC_SENABLE','PLIC_SPRIORITY','PLIC_SCLAIM'],
 csr:['scause','sepc','stvec','sie','sstatus'],
 gpr:['a7','a0','a1','a2']
}
assert.deepEqual(groups.map(g=>g.id),Object.keys(owners))
assert.equal(registerTargets.length,8)
for(const target of registerTargets){
 const [group,name]=target.split('/')
 assert(owners[group].some(r=>r.toLowerCase()===name),target)
}

const input=snapshot(blank(),97,'cooked',8).s
const original=structuredClone(input)
let count=0
const refs=new Set()
for(const mode of Object.keys(modes))for(const byte of [4,8,13,21,23,32,60,97,98,127])for(const prior of mode==='raw'?[blank()]:[blank(),input]){
 for(const {id} of groups){
  const group=registerGroup(id,byte,prior,mode)
  assert.deepEqual(group.rows.map(r=>r.name),owners[id])
  assert(group.title&&group.summary&&group.kind)
  for(const r of group.rows){
   assert(r.value&&r.where&&r.title&&r.detail&&r.refs.length)
   for(const [file,a,b,h] of r.refs){
    const data=sources[file].split('\n')
    assert(a<=h&&h<=b&&b<=data.length&&data[h-1].trim(),[file,a,b,h].join(' '))
    refs.add([file,a,b,h].join(':'))
   }
   if(r.name==='RHR')assert.equal(r.value,hex(byte))
   if(r.name==='a2')assert.equal(r.value,mode==='raw'?'1':mode==='cooked'?'127':'64')
  }
  count++
 }
}
assert.deepEqual(input,original)
const val=(id,name,byte=97,mode='cooked',prior=blank())=>registerGroup(id,byte,prior,mode).rows.find(r=>r.name===name).value
assert.equal(val('plic','PLIC_SENABLE'),'0x00000402')
assert.equal(val('plic','PLIC_SCLAIM'),'Đọc 10 · Ghi 10')
assert.equal(val('csr','scause'),'0x8000000000000009')
assert.equal(val('gpr','a7'),'5')
assert.equal(val('uart','THR',13),'0x0A')
assert.equal(val('uart','THR',97,'noecho'),'Không ghi')
assert.equal(val('uart','THR',13,'raw'),'Không ghi')
assert.equal(val('uart','THR',127),'Không ghi')
assert.equal(val('uart','THR',127,'cooked',input),'08 20 08 × 1')
assert.equal(val('gpr','a0'),'Chưa trả')
assert.equal(val('gpr','a0',97,'raw'),'1')
assert.equal(val('gpr','a0',4),'0')
assert.equal(val('gpr','a0',13,'cooked',input),'2')
assert.equal(val('gpr','a0',4,'cooked',input),'1 rồi 0')
console.log(count,'register group snapshots;',refs.size,'source references; ownership, echo, read and EOF OK')
