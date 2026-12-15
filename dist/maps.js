import {sourceTree,originLabel,pathOrigin} from './source-tree.js'
import {kernelDiagram} from './kernel-map.js'
import {branches,functions as ttyFunctions} from './tty-functions.js'
import {icon} from './icons.js'
import {english} from './english.js'
import {blocks} from './blocks-data.js'
export const views={'ma-nguon':['Mã nguồn','folder','tty'],'kien-truc':['Kiến trúc','layers','firmware'],kernel:['Kiến trúc Kernel','chip','kFile'],tty:['console.c','code','devsw'],'tty-functions':['Chức năng TTY','tree','ttyPurpose'],'user-space':['User Space','process','edit']}
export const sessionTitle={vi:'Khởi tạo và điều khiển phiên',en:'Session startup and control'}
const repository={vi:sourceTree(),en:sourceTree(true)}
export function diagrams(lang,focus){
const en=lang==='en'
const t=(english,vietnamese)=>en?english:vietnamese
const button=(id,label,sub='',cls='',glyph='')=>`<button class="unit ${cls}" data-unit="${id}" title="${id==='init'?label:en?english[id][0]:blocks[id].title}">${glyph?icon(glyph,19):''}<span><strong>${label}</strong>${sub?'<small>'+sub+'</small>':''}</span></button>`
const row=(...items)=>`<div class="unitrow col${items.length}">${items.join('')}</div>`
const group=(title,meta,color,contents,glyph='layers')=>`<section class="cluster ${color}"><div class="gtitle">${icon(glyph,17)}<h3>${title}</h3><span>${meta}</span></div>${contents}</section>`
const arrow=(dir='down')=>`<i aria-hidden="true" class="arrow ${dir}"></i>`
const junction=label=>`<div class="junction">${arrow()}<span>${label}</span></div>`
const fork=label=>`<div class="fork"><span>${label}</span></div>`
const root=(id,title,color='violet',glyph='github')=>`<div class="apex ${color}">${button(id,title,'','',glyph)}</div>`
const b=button
const hardwareGroup=(title,...units)=>`<div class="hardwareGroup" role="group" aria-label="${title}">
 <h4>${title}</h4><div>${units.join('')}</div>
</div>`
const namesOf=(...paths)=>`<span class="architectureFileNames">${paths.map(path=>{
 const name=path.split('/').at(-1)
 const status=pathOrigin(path)
 return status?`<code class="fileOriginBadge" data-origin="${status}" title="${originLabel(status,en)}">${name}<span class="fileOriginSr"> · ${originLabel(status,en)}</span></code>`:`<code>${name}</code>`
 }).join(' · ')}</span>`
const sharedKernel=()=>`<div class="architectureShared">${b('shared',t('Shared components','Thành phần dùng chung'),
 `<span class="architectureSharedNotes">
  <span><code>arch/</code> · ${t('RISC-V registers and address map','Thanh ghi RISC-V và bản đồ địa chỉ')}</span>
  <span><code>lock/</code> · ${t('Synchronization locks','Khóa đồng bộ')}</span>
  <span><code>lib/</code> · ${t('Kernel helpers','Hàm tiện ích kernel')}</span>
 </span>`)}</div>`
const functionCaptions={
 ttyIO:'Input/Output',lineRules:'Line Discipline',ttyConfig:'Terminal Configuration',
 multiTTY:'Multi-TTY',ttyJobs:'Job Control &amp; Signals',ttySync:'Synchronization'
}
const functionTree=()=>`
 <div class="ttyFunctionOverview">
  ${b('ttyPurpose','TTY Layer','<code>kernel/tty/console.c</code>','fnRoot violet')}
  <div class="functionFork" aria-hidden="true"></div>
  <div class="functionBranches">${branches.map(([id,color,,items])=>{
   const [title]=ttyFunctions[id][lang]
   return `<section class="cluster ${color}" aria-label="${title}">
    ${b(id,title,'','fnGroup')}
    <div class="fnChildren">${items.map(key=>{
     const info=ttyFunctions[key]
     const label=t(info.en[0],key==='ttyIO'?'Quản lý vào/ra':info.vi[0])
     const caption=en?'':'<span class="fnCaption">'+functionCaptions[key]+'</span>'
     const code=info.code.split(' · ').map(part=>'<code>'+part+'</code>').join('')
     return b(key,label,caption+'<span class="fnCode">'+code+'</span>','fnItem')
    }).join('')}</div>
   </section>`
  }).join('')}</div>
 </div>`
return {
 'tty-functions':functionTree(),
 'ma-nguon':root('repo','hedieuhanh-hust/')+repository[lang]+
  `<div class="buildrow sky"><span><code>kernel/kernel</code> + <code>fs.img</code></span>${arrow('right')}${b('qemu','QEMU virt','','','chip')}</div>`,
 'kien-truc':group('User Space','U-mode','green',
   row(b('init',sessionTitle[lang],
         `<span class="sessionRole">${namesOf('user/init.c')}<span aria-hidden="true">→</span><span>${t('Starts the shell','Khởi chạy shell')}</span></span>
          <span class="sessionRole">${namesOf('user/sh.c')}<span aria-hidden="true">→</span><span>${t('Reads commands','Nhận lệnh')} · Job Control</span> <span class="sessionCommands">(<code>jobs</code>, <code>fg</code>, <code>bg</code>)</span></span>`,
         'architectureSession'),
       b('apps',t('Applications','Ứng dụng'),namesOf('user/cat.c','user/echo.c','user/grep.c','user/ttydemo.c','user/spin.c')),
       b('stub',t('Library and syscall stubs','Thư viện và System Call Stubs'),namesOf('user/ulib.c','user/usys.S')))+
   row(b('userFsTools',t('File System utilities','Tiện ích File System'),namesOf('user/ls.c','user/mkdir.c','user/rm.c','user/ln.c')),
       b('userTests',t('Test programs','Chương trình kiểm thử'),namesOf('user/usertests.c','user/forktest.c'))),'process')+
   `<div class="junction double"><span>${t('ecall to kernel','ecall vào kernel')}</span>${arrow()}${arrow('up')}<span>${t('sret to user','sret về user')}</span></div>`+
  group('Kernel Space','S-mode','violet',
   row(b('syscall',t('Traps and system calls','Trap và System Call'),namesOf('kernel/trap/trap.c','kernel/trap/syscall.c')),b('process','Processes',namesOf('kernel/proc/proc.c','kernel/proc/sysproc.c')),b('memory','Memory',namesOf('kernel/mm/vm.c','kernel/mm/kalloc.c')))+
   '<div class="architectureSubsystems">'+
    b('files','File System',namesOf('kernel/fs/fs.c','kernel/fs/file.c'))+
    group('I/O Management','','sky architectureIO',
     row(b('tty','TTY Layer',namesOf('kernel/tty/console.c','kernel/tty/termios.h')),b('drivers','Device Drivers',namesOf('kernel/drivers/uart.c','kernel/drivers/plic.c','kernel/drivers/virtio_disk.c'))))+
   '</div>'+sharedKernel()+
   `<div class="architectureKernelBase"><div class="architectureBootCapGrid"><div class="architectureBootCap gold">
     <h3 class="architectureBootTitle">${t('Boot only','Chỉ lúc khởi động')}</h3>
     <div class="architectureBootZone architectureBootSupervisor violet" role="group" aria-label="S-mode">
      <span class="architectureMode">S-mode</span>
      ${b('core',t('Kernel initialization','Khởi tạo kernel'),
        '<code>main()</code> · '+namesOf('kernel/boot/main.c'),'architectureBootTarget violet')}
     </div>
   </div></div></div>`,'chip')+
  `<div class="bootrow">
   <div class="direct sky">${arrow()}<div><strong>MMIO</strong><small>${t('Runtime','Khi vận hành')}</small><strong>IRQ</strong></div>${arrow('up')}</div>
   <div class="architectureBoot" role="group" aria-label="${t('Boot sequence','Luồng khởi động')}">
    <div class="architectureBootExit gold">
     <span class="architectureMret violet" role="img" aria-label="start() → mret → main()">${arrow('up')}<code>mret</code></span>
    </div>
    <section class="architectureBootFrame gold">
    <div class="architectureBootZone architectureBootMachine gold" role="group" aria-label="M-mode">
     <span class="architectureMode">M-mode</span>
     ${b('firmware','Firmware (QEMU Boot ROM)','<code>-bios none</code>','architectureBootStage gold')}
     <span class="architectureBootArrow" aria-hidden="true">${arrow('right')}</span>
     ${b('boot',t('Kernel startup code','Mã khởi động kernel'),
       namesOf('kernel/boot/entry.S','kernel/boot/start.c'),'architectureBootStage violet')}
    </div>
    </section>
   </div>
  </div>`+
  group('Hardware',t('Emulated by QEMU virt','Máy ảo QEMU virt'),'sky',
   '<div class="architectureHardware">'+
    hardwareGroup('Processing and Memory',
      b('cpu','CPU','RISC-V'),b('ram','RAM','128 MiB'))+
    hardwareGroup('I/O Devices',
      b('uart','UART0','IRQ 10'),b('disk','VirtIO',t('Disk · IRQ 1','Đĩa · IRQ 1')))+
    hardwareGroup('Interrupt Control',
      b('plic','PLIC',t('Interrupt controller','Interrupt Controller')))+
   '</div>','chip'),
 kernel:kernelDiagram(lang,b,icon,focus),
 'tty':`<div class="cFile"><div class="kHeader">kernel/tty/console.c<span>${t('Implementation','Triển khai')}</span></div>
  <div class="cEntry">
   <div class="cCaller">
    ${b('devsw','consoleinit()','devsw[CONSOLE] · read / write / ioctl','violet')}
    <div class="kLine"><i aria-hidden="true"></i><span>${t('Registers callbacks','Đăng ký hàm xử lý')}</span></div>
    <div class="cMethods">
  ${b('reader','consoleread()',t('Reads fgpgid, w · updates r','Đọc fgpgid, w · sửa r'),'violet')}
  ${b('writer','consolewrite()',t('Updates line · queues hidden output','Sửa line · đệm đầu ra khi ẩn'),'violet')}
  ${b('ioctl','consoleioctl()',t('Gets or sets lflag, fgpgid','Đọc hoặc đặt lflag, fgpgid'),'violet')}
    </div>
   </div>
   <div class="cCaller">
    ${b('driver','uartintr()',t('Caller · uart.c','Bên gọi · uart.c'),'sky')}
    <div class="kLine"><i aria-hidden="true"></i><span>${t('Calls','Gọi')}</span></div>
  ${b('discipline','consoleintr()',t('Checks lflag · edits buf, e, w','Xét lflag · sửa buf, e, w'),'sky')}
   </div>
  </div>
  <div class="cLegend" aria-live="polite"></div>
  <div class="cThree">${b('lock','cons.lock','spinlock','violet')}${b('cons','cons.tty[NTTY]','tty0 · tty1','violet')}${b('switch','cons.active','switchtty()','violet')}</div>
  <div class="kLine"><i></i><span>${t('cons.tty[i] · one per terminal','cons.tty[i] · mỗi terminal một phần tử')}</span></div>
  ${group('struct tty',t('Per-terminal state','Trạng thái riêng'),'sky',
    `<div class="cThree">${b('struct','struct tty','tty[minor]')}${b('input','buf[128]','Input Buffer')}${b('flags','lflag','ECHO · ICANON · ISIG')}${b('fg','fgpgid',t('Foreground group','Nhóm tiền cảnh'))}${b('out','obuf[2048]','Output Buffer')}${b('line','line[128]','linelen')}</div>`,'memory')}
  ${group(t('Helpers and external calls','Hàm hỗ trợ và lời gọi ra ngoài'),'','gold',
   `<div class="cThree">${b('echo','consputc()','echoerase() · uartputc_sync()')}${b('signals','ksignal()','proc.c')}${b('wait','sleep_prepare() · wakeup()','proc.c')}</div>`,'pulse')}
  </div>`,
 'user-space':root('init','/init','green','process')+
  fork(t('fork() and exec("sh")','fork() và exec("sh")'))+
  `<div class="split green">${b('sh0',t('Shell on console','Shell trên console'),'fd 0, 1, 2 · minor 0','','terminal')}${b('sh1',t('Shell on tty1','Shell trên tty1'),'fd 0, 1, 2 · minor 1','','terminal')}</div>`+
  junction(t('Each shell has its own state','Mỗi shell có trạng thái riêng'))+
  group(t('Inside the shell','Bên trong shell'),'user/sh.c','green',
   row(b('shell','getcmd()',t('Read command','Nhận lệnh')),b('edit','readline()',t('Raw mode and history','Raw · lịch sử')),b('builtin','builtin()','jobs · fg · bg'))+
   row(b('jobs',t('Job table and fgjob()','Job Table và fgjob()'),t('PGID · waitpid · TTY modes','PGID · waitpid · chế độ TTY')),b('runjob',t('runjob() and runcmd()','runjob() và runcmd()'),'fork · pipe · exec')),'terminal')+
  junction(t('External commands run in child processes','Lệnh ngoài chạy trong tiến trình con'))+
  group(t('Standalone programs','Chương trình độc lập'),t('In fs.img','Trong fs.img'),'sky',
   row(b('apps','cat · ls · grep',t('xv6 utilities','Tiện ích xv6')),b('demo','ttydemo',t('Test TTY modes','Thử chế độ TTY')),b('tools','counter · spin',t('Test job control','Thử Job Control'))),'code')+
  group('User Library',t('Linked into programs','Liên kết vào chương trình'),'violet host',
   row(b('lib','user.h · printf.c',t('Declarations and helpers','Khai báo và tiện ích')),b('ulib','ulib.c','tcsetattr · tcsetpgrp'),b('stub','usys.S',t('Generated by usys.pl','Sinh từ usys.pl'))),'layers')+
  `<div class="boundary">${arrow()}${b('syscall',t('ecall · enter kernel space','ecall · vào Kernel Space'),'syscall.c','','chip')}</div>`
}
}
export const drawingsByView=diagrams("vi")
