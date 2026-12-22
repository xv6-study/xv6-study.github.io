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
// Display groups only, in suggested reading order. All Git paths stay directly
// under kernel/. The levels match the Architecture diagram: the TTY Layer is part
// of I/O Management. Entries are [label, Architecture block, Files or subgroups, vi, en].
const kernelGroups=[
 ['I/O Management',null,[
   ['TTY Layer','tty',['console.c','termios.h'],
    'Nhận phím, sửa dòng, echo và gửi tín hiệu Ctrl-C, Ctrl-Z. Đọc console.c trước, termios.h định nghĩa các cờ và lệnh ioctl.',
    'Handles keys, line editing, echo and the Ctrl-C and Ctrl-Z signals. Read console.c first; termios.h defines the flags and ioctl commands.'],
   ['Device Drivers','drivers',['uart.c','plic.c','virtio_disk.c','virtio.h'],
    'Giao tiếp với phần cứng. uart.c nhận và gửi từng byte cho Terminal, plic.c quản lý ngắt, virtio_disk.c đọc ghi đĩa.',
    'Talks to the hardware. uart.c moves Terminal bytes, plic.c manages interrupts and virtio_disk.c reads and writes the disk.']
  ],
  'Quản lý vào ra. Device Drivers làm việc với phần cứng, TTY Layer nằm trên UART Driver để xử lý ký tự và dòng lệnh.',
  'Manages input and output. Device Drivers work with the hardware; the TTY Layer sits above the UART Driver and handles characters and lines.'],
 ['Processes & Signals','process',['proc.h','proc.c','signal.h','wait.h','sysproc.c','swtch.S','exec.c','elf.h'],
  'Tạo, lập lịch, dừng và đánh thức tiến trình. Job Control dùng pgid và trạng thái STOPPED trong proc.h, xử lý tín hiệu trong proc.c.',
  'Creates, schedules, stops and wakes processes. Job Control uses pgid and the STOPPED state in proc.h, with signal handling in proc.c.'],
 ['Traps & System Calls','syscall',['trampoline.S','trap.c','syscall.c','syscall.h','kernelvec.S'],
  'Cửa vào kernel. Trap từ User Space đi qua trampoline.S tới trap.c, system call đi tiếp tới syscall.c.',
  'The way into the kernel. Traps from User Space go through trampoline.S to trap.c, and system calls continue to syscall.c.'],
 ['File System','files',['sysfile.c','file.c','file.h','pipe.c','fs.c','fs.h','log.c','bio.c','buf.h','fcntl.h','stat.h'],
  'Đi từ System Call xuống đĩa: sysfile.c → file.c → fs.c → log.c → bio.c. Với thiết bị như Console, file.c gọi qua bảng devsw.',
  'From System Calls down to the disk: sysfile.c → file.c → fs.c → log.c → bio.c. For devices such as the Console, file.c calls through the devsw table.'],
 ['Memory','memory',['kalloc.c','vm.c','vm.h'],
  'kalloc.c cấp phát từng trang vật lý. vm.c dựng Page Table và chép dữ liệu giữa User Space và kernel.',
  'kalloc.c allocates physical pages. vm.c builds Page Tables and copies data between User Space and the kernel.'],
 ['Shared Components','shared',[
   ['Locks',null,['spinlock.c','spinlock.h','sleeplock.c','sleeplock.h'],
    'Bảo vệ dữ liệu dùng chung. Spinlock chờ bằng vòng lặp, sleeplock cho tiến trình ngủ khi phải chờ lâu.',
    'Protects shared data. A spinlock waits in a loop, while a sleeplock lets the process sleep during long waits.'],
   ['RISC-V',null,['riscv.h','memlayout.h'],
    'riscv.h chứa hàm đọc ghi thanh ghi. memlayout.h ghi địa chỉ RAM và các thiết bị MMIO.',
    'riscv.h has the register accessors. memlayout.h lists RAM and MMIO device addresses.'],
   ['Kernel Library',null,['printk.c','string.c'],
    'Hàm tiện ích cho toàn kernel: in thông báo, xử lý bộ nhớ và chuỗi.',
    'Helpers for the whole kernel: printing messages, memory and string operations.'],
   ['Common Headers',null,['defs.h','param.h','types.h'],
    'Khai báo chung mà hầu hết File trong kernel đều dùng. Tra cứu khi gặp tên hàm hoặc hằng số lạ.',
    'Shared declarations used by most kernel files. Look here for unfamiliar functions or constants.']
  ],
  'Không phải một phân hệ riêng. Đây là khóa, hàm tiện ích và khai báo mà các phân hệ cùng dùng.',
  'Not a subsystem of its own. These locks, helpers and declarations are used by every subsystem.'],
 ['Boot','core',['entry.S','start.c','main.c','kernel.ld'],
  'Mã chỉ chạy lúc khởi động. Đọc theo thứ tự: entry.S → start.c (M-mode) → main.c (S-mode). kernel.ld đặt kernel vào bộ nhớ.',
  'Runs only at startup. Read in order: entry.S → start.c (M-mode) → main.c (S-mode). kernel.ld places the kernel in memory.']
]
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
function branch(name,count,content,prefix,kind='user'){
 const main=prefix==='kernel/'||prefix==='user/'
 const attr=prefix?`data-dir="${prefix}"`:`data-${kind}-group="${esc(name)}"`
 return `<div class="folderRow"><details class="sourceDir" ${attr}>
  <summary>${icon('folder',18)}<strong>${esc(name)}${prefix?'/':''}</strong><small>${count}</small>${icon('down',16)}</summary>
  <div class="fileList">${content}</div>
 </details>
  ${main?`<button class="dirInfo" data-unit="${name}" aria-label="${name}/ · Info">${icon('detail',18)}</button>`:''}
 </div>`
}
function kernelFolder(en){
 const paths=group('kernel/')
 const remaining=new Set(paths)
 const groupBranch=([label,block,items,vi,english])=>{
  let count=0
  const content=items.map(item=>{
   if(Array.isArray(item)){
    const sub=groupBranch(item)
    count+=sub.count
    return sub.html
   }
   const path='kernel/'+item
   if(!remaining.delete(path))return ''
   count++
   return file(path,en)
  }).join('')
  if(!count)return {count,html:''}
  const link=block?`<a href="#so-do/kien-truc/${block}">${icon('layers',15)}${en?'View in Architecture':'Xem trong Kiến trúc'}</a>`:''
  const note=`<div class="groupNote"><p>${en?english:vi}</p>${link}</div>`
  return {count,html:branch(label,count,note+content,'','kernel')}
 }
 const groups=kernelGroups.map(entry=>groupBranch(entry).html)
 const heading=`<div class="groupHint">${en?'Grouped by subsystem':'Nhóm theo phân hệ'}</div>`
 // A new File stays visible here until it is given a group.
 return branch('kernel',paths.length,heading+groups.join('')+[...remaining].map(path=>file(path,en)).join(''),'kernel/')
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
  <div class="split"><div class="violet">${kernelFolder(en)}</div><div class="green">${userFolder(en)}</div></div>
  <div class="split gold">${folder('mkfs/',en)}${folder('.github/',en)}</div>
  <div class="rootLabel">${en?'Files at repository root':'File ở thư mục gốc'}</div>
  <div class="rootFiles sky">${files.filter(p=>!p.includes('/')).map(path=>file(path,en)).join('')}</div>
 </div>`
}
