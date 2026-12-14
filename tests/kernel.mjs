import assert from 'node:assert/strict'
import {blocks} from '../dist/blocks-data.js'
import {diagrams} from '../dist/maps.js'
import {excerpt,fieldAccess} from '../dist/study.js'
import {paths,kernelUnits} from '../dist/kernel-map.js'
const listed=html=>[...html.matchAll(/data-unit="([^"]+)"/g)].map(m=>m[1])
const events=name=>paths[name][2].map(a=>a[0])
for(const lang of ['en','vi']){
 const {kernel,tty}=diagrams(lang)
 assert.deepEqual(listed(kernel).sort(),Object.keys(kernelUnits).sort())
 for(const tag of ['FD_DEVICE','FD_INODE','FD_PIPE','IRQ 10','IRQ 1','STIP','SEIP','S-mode','MMIO'])assert(kernel.includes(tag))
 assert.match(tty,/consoleinit\(\).*devsw\[CONSOLE\].*consoleread\(\).*consolewrite\(\).*consoleioctl\(\).*uartintr\(\).*consoleintr\(\)/s)
 assert(tty.includes('cLegend'))
 for(const [key,fields] of Object.entries(fieldAccess)){
  assert(listed(tty).includes(key))
  for(const [name,access] of Object.entries(fields)){
   assert(listed(tty).includes(name))
   assert(['R','W','R/W'].includes(access))
  }
 }
 for(const [name,[,,path]] of Object.entries(paths)){
  const html=diagrams(lang,name).kernel
  assert(!html.includes('undefined'))
  assert(html.includes('value="'+name+'" selected'))
  assert.deepEqual(listed(html),events(name))
  const refs=[...html.matchAll(/data-ref="(\d+)"/g)].map(m=>+m[1])
  assert.equal(refs.length,path.length)
  for(const [i,[id,,,index=0]] of path.entries()){
   assert.equal(refs[i],index)
   assert(excerpt(blocks[id].refs[index]).join('').trim())
  }
 }
}
assert.deepEqual(events('uart'),['hUART','hPLIC','hCPU','kTrap','kIRQ','kExt','kPlic','hPLIC','kExt','kUART','hUART','kUART','kTTY','kExt','kPlic','hPLIC'])
assert.deepEqual(events('timer'),['hTimer','hCPU','kTrap','kIRQ','kClock','hTimer'])
assert(!events('disk').includes('kTTY'))
assert(!events('pipe').includes('kDisk'))
assert(!events('ioctl').some(id=>['kPipe','kDisk','kFS'].includes(id)))
assert(!events('echo').includes('kSys'))
assert(!events('write').includes('kEcho'))
assert.equal(fieldAccess.reader.fg,'R')
assert.equal(fieldAccess.discipline.flags,'R')
assert.equal(fieldAccess.ioctl.flags,'R/W')
console.log('OK: 20 kernel and hardware blocks, 10 bilingual traces, console.c fields and source links.')
