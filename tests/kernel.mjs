import assert from 'node:assert/strict'
import {blocks} from '../dist/blocks-data.js'
import {diagrams} from '../dist/maps.js'
import {excerpt,fieldAccess} from '../dist/study.js'
import {paths,kernelUnits} from '../dist/kernel-map.js'
const listed=html=>[...html.matchAll(/data-unit="([^"]+)"/g)].map(m=>m[1])
const events=name=>paths[name][2].map(a=>a[0])
for(const lang of ['en','vi']){
 const {kernel,tty,'kien-truc':architecture}=diagrams(lang)
 const io=architecture.match(/<section class="cluster sky architectureIO">.*?<\/section>/s)?.[0]
 assert(io?.includes('I/O Management'))
 assert.deepEqual(listed(io),['tty','drivers'])
 assert.match(architecture,/<section class="cluster violet">.*?Kernel Space.*?data-unit="syscall".*?data-unit="files".*?architectureIO/s)
 const hardware=architecture.match(/<section class="cluster sky">.*?Hardware.*?<\/section>/s)?.[0]
 assert(hardware)
 const roles=[...hardware.matchAll(/class="hardwareGroup"[^>]*>\s*<h4>([^<]+)<\/h4><div>(.*?)<\/div>/gs)]
 assert.deepEqual(roles.map(([,title])=>title),['Processing and Memory','I/O Devices','Interrupt Control'])
 assert.deepEqual(roles.map(([,,units])=>listed(units)),[['cpu','ram'],['uart','disk'],['plic']])
 assert.deepEqual(listed(hardware),['cpu','ram','uart','disk','plic'])
 assert(!hardware.includes('class="arrow '))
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

// verified file provenance: keep actual paths and omit trivial path-only changes.
const {sourceTree,originLegend}=await import('../dist/source-tree.js')
const {fileProvenance,provenanceRevision}=await import('../dist/file-provenance.js')
const {revision}=await import('../dist/sources.js')
const {previews}=await import('../dist/file-previews.js')
assert.equal(provenanceRevision,revision)
assert(Object.keys(fileProvenance).every(path=>Object.hasOwn(previews,path)))
assert.equal(Object.values(fileProvenance).filter(x=>x==='added').length,11)
assert.equal(Object.values(fileProvenance).filter(x=>x==='modified').length,22)
assert.equal(fileProvenance['kernel/tty/termios.h'],'added')
assert.equal(fileProvenance['kernel/tty/console.c'],'modified')
assert.equal(fileProvenance['kernel/trap/syscall.h'],'modified')
for(const path of ['kernel/drivers/uart.c','kernel/drivers/plic.c','user/cat.c','kernel/boot/kernel.ld']){
 assert.equal(Object.hasOwn(fileProvenance,path),false,path+' should remain neutral')
}
for(const en of [false,true]){
 const tree=sourceTree(en)
 assert.match(tree,/<div class="fileOriginLegend"/)
 assert.equal((tree.match(/data-origin="added"/g)||[]).length,12)
 assert.equal((tree.match(/data-origin="modified"/g)||[]).length,23)
 assert.match(tree,/data-file="kernel\/tty\/console\.c"[^>]*>[^]*?<small class="fileOriginBadge" data-origin="modified"/)
 const neutral=`data-origin="neutral">${en?'Unchanged':'Giữ nguyên'}</small>`
 assert(tree.includes(neutral))
 assert(originLegend(en).includes(neutral))
}

for(const lang of ['en','vi']){
 const ar=diagrams(lang)['kien-truc']
 assert(!ar.includes('fileOriginLegend')) // The architecture legend belongs in the title bar.
 assert.match(ar,/<code class="fileOriginBadge" data-origin="modified"[^>]*>console\.c/)
 assert.match(ar,/<code class="fileOriginBadge" data-origin="added"[^>]*>termios\.h/)
 assert.match(ar,/<code>uart\.c<\/code>/)
}

for(const lang of ['en','vi']){
 const ar=diagrams(lang)['kien-truc']
 const common=ar.match(/<div class="architectureShared">.*?<\/div>/s)?.[0]
 assert(common && ['arch/','lock/','lib/'].every(dir=>common.includes(dir)))
 assert.deepEqual(listed(common),['shared'])
 assert.match(common,/<button class="unit [^"]*" data-unit="shared"/)
 const kernel=ar.slice(ar.indexOf('<h3>Kernel Space'),ar.indexOf('<div class="bootrow">'))
 assert.match(kernel,/<h3>Kernel Space<\/h3><span>S-mode<\/span>.*?architectureShared.*?data-unit="core".*?main\(\).*?main\.c/s)
 assert(kernel.includes(lang==='en'?'Kernel initialization':'Khởi tạo kernel'))
 assert.match(kernel,/architectureBootCap gold.*?architectureBootTitle.*?architectureBootSupervisor.*?<span class="architectureMode">S-mode<\/span>.*?data-unit="core"/s)
 const boot=ar.match(/<div class="architectureBoot"[^>]*>.*?<\/section>\s*<\/div>\s*<\/div>/s)?.[0]
 assert(boot)
 assert.deepEqual(listed(boot),['firmware','boot'])
 assert.match(boot,/architectureMret.*?architectureBootMachine.*?>M-mode<\/span>/s)
 const frame=boot.slice(boot.indexOf('<section class="architectureBootFrame gold">'))
 assert(kernel.includes(`<h3 class="architectureBootTitle">${lang==='en'?'Boot only':'Chỉ lúc khởi động'}</h3>`))
 assert.equal(boot.match(/>M-mode</g)?.length,1)
 assert.deepEqual(listed(frame),['firmware','boot'])
 assert(!frame.includes('mret'))
 const stages=[...frame.matchAll(/<button class="unit architectureBootStage [^"]+"[^>]*><span><strong>(.*?)<\/strong>.*?<\/button>/gs)]
 assert.deepEqual(stages.map(([,name])=>name),['Firmware (QEMU Boot ROM)',lang==='en'?'Kernel startup code':'Mã khởi động kernel'])
 assert(!/entry\.S|start\.c/.test(stages[0][0]))
 assert(/entry\.S.*start\.c/s.test(stages[1][0]))
 assert.match(boot,/architectureMret[^>]*>.*?class="arrow up".*?<code>mret<\/code>/s)
 assert.match(ar,/class="direct sky".*?MMIO.*?IRQ.*?class="architectureBoot"/s)
}

for(const lang of ['en','vi']){
 const ar=diagrams(lang)['kien-truc']
 const user=ar.match(/<section class="cluster green">.*?<\/section>/s)?.[0]
 assert(user)
 assert.deepEqual(listed(user),['init','apps','stub','userFsTools','userTests'])
 const session=lang==='en'?'Session startup and control':'Khởi tạo và điều khiển phiên'
 assert(user.includes(`data-unit="init" title="${session}"><span><strong>${session}</strong>`))
 const roles=user.split('class="sessionRole"').slice(1).map(row=>row.split('</button>')[0])
 assert.equal(roles.length,2)
 assert(roles[0].includes('init.c')&&roles[0].includes(lang==='en'?'Starts the shell':'Khởi chạy shell'))
 assert(roles[1].includes('sh.c')&&roles[1].includes(lang==='en'?'Reads commands · Job Control':'Nhận lệnh · Job Control'))
 assert(roles[1].includes('(<code>jobs</code>, <code>fg</code>, <code>bg</code>)'))
 assert(diagrams(lang)['user-space'].includes('data-unit="init" title="/init"'))
 assert.match(user,/data-unit="userFsTools".*?ls\.c.*?mkdir\.c.*?rm\.c.*?ln\.c/s)
 assert.match(user,/data-unit="userTests".*?usertests\.c.*?forktest\.c/s)
 assert(!user.includes('test-jobctl.py'))
}
