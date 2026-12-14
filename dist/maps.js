import {kernelDiagram} from './kernel-map.js'
import {branches,functions as ttyFunctions} from './tty-functions.js'
import {icon} from './icons.js'
import {english} from './english.js'
import {blocks} from './blocks-data.js'
export const views={'ma-nguon':['Mã nguồn','folder','tty'],'kien-truc':['Kiến trúc','layers','firmware'],kernel:['Kiến trúc Kernel','chip','kFile'],tty:['console.c','code','devsw'],'tty-functions':['Chức năng TTY','tree','ttyPurpose'],'user-space':['User Space','process','edit']}
export function diagrams(lang,focus){
const en=lang==='en'
const t=(english,vietnamese)=>en?english:vietnamese
const button=(id,label,sub='',cls='',glyph='')=>`<button class="unit ${cls}" data-unit="${id}" title="${en?english[id][0]:blocks[id].title}">${glyph?icon(glyph,19):''}<span><strong>${label}</strong>${sub?'<small>'+sub+'</small>':''}</span></button>`
const row=(...items)=>`<div class="unitrow col${items.length}">${items.join('')}</div>`
const group=(title,meta,color,contents,glyph='layers')=>`<section class="cluster ${color}"><div class="gtitle">${icon(glyph,17)}<h3>${title}</h3><span>${meta}</span></div>${contents}</section>`
const arrow=(dir='down')=>`<i aria-hidden="true" class="arrow ${dir}"></i>`
const junction=label=>`<div class="junction">${arrow()}<span>${label}</span></div>`
const fork=label=>`<div class="fork"><span>${label}</span></div>`
const tree=(color,root,children)=>`<section class="cluster branch ${color}">${root}<div class="leaves">${children.join('')}</div></section>`
const root=(id,title,color='violet',glyph='github')=>`<div class="apex ${color}">${button(id,title,'','',glyph)}</div>`
const leaf=(id,title,sub)=>button(id,title,sub,'leaf')
const b=button
const functionTree=()=>`
 <div class="apex violet">${b('ttyPurpose','TTY Layer','kernel/tty/console.c','','terminal')}</div>
 <div class="functionFork" aria-hidden="true"></div>
 <div class="functionBranches">${branches.map(([id,color,glyph,items])=>{
  const [title,,,summary]=ttyFunctions[id][lang]
  return `<section class="cluster ${color}" aria-label="${title}">
   ${b(id,title,summary,'fnGroup',glyph)}
   <div class="fnChildren">${items.map(key=>{
    const info=ttyFunctions[key]
    return b(key,info[lang][0],info[lang][3]+'<code>'+info.code+'</code>','fnItem')
   }).join('')}</div>
  </section>`
 }).join('')}</div>`
return {
 'tty-functions':functionTree(),
 'ma-nguon':root('repo','hedieuhanh-hust/')+fork('')+
  `<div class="split">${tree('violet',b('kernel','kernel/','xv6 Kernel','directory','folder'),[
   leaf('tty','tty/console.c · tty/termios.h',t('TTY and input modes','TTY và chế độ nhập')),
   leaf('interrupt','trap/trap.c · drivers/plic.c · drivers/uart.c','Interrupts & Drivers'),
   leaf('files','trap/syscall.c · fs/sysfile.c · fs/file.c',t('System calls, files and devices','System Call, tệp và thiết bị')),
   leaf('process','proc/proc.c · proc/proc.h · proc/signal.h','Processes & Signals'),
   leaf('core','boot/main.c · mm/vm.c · fs/fs.c',t('Startup, memory and file system','Khởi tạo, Memory và File System'))
  ])}${tree('green',b('user','user/',t('Programs and libraries','Chương trình và thư viện'),'directory','folder'),[
   leaf('init','init.c',t('Launch two shells','Khởi chạy hai shell')),
   leaf('shell','sh.c',t('Line editing and job control','Soạn dòng và Job Control')),
   leaf('ulib','ulib.c · user.h',t('Terminal helpers','Các hàm hỗ trợ terminal')),
   leaf('stub','usys.pl',t('Generate system call stubs','Sinh System Call Stubs')),
   leaf('demo','ttydemo.c',t('Test three TTY modes','Thử ba chế độ TTY'))
  ])}</div>`+
  group(t('Tools and documentation','Công cụ và tài liệu'),'Host','gold host',
   row(b('mkfs','mkfs/mkfs.c',t('Create disk image','Tạo Disk Image')),b('build','Makefile · test-jobctl.py',t('Build and test','Biên dịch và kiểm thử')),b('docs','README.md · DESIGN.md',t('Usage and design','Hướng dẫn và thiết kế'))),'folder')+
  `<div class="buildrow sky"><span><code>kernel/kernel</code> + <code>fs.img</code></span>${arrow('right')}${b('qemu','QEMU virt','','','chip')}</div>`,
 'kien-truc':group('User Space','U-mode','green',
   row(b('init',t('init and shell','init và shell'),'init.c · sh.c'),b('apps',t('Applications','Ứng dụng'),'cat · ttydemo · spin'),b('stub',t('Library and syscall stubs','Thư viện và System Call Stubs'),'ulib.c · usys.S')),'process')+
   `<div class="junction double"><span>${t('ecall to kernel','ecall vào kernel')}</span>${arrow()}${arrow('up')}<span>${t('sret to user','sret về user')}</span></div>`+
  group('Kernel Space',t('S-mode at runtime','S-mode khi vận hành'),'violet',
   row(b('syscall',t('Traps and system calls','Trap và System Call'),'trap.c · syscall.c'),b('process','Processes','proc.c · sysproc.c'),b('memory','Memory','vm.c · kalloc.c'))+
   row(b('files','File System & Devices','fs.c · file.c'),b('tty','TTY Layer','console.c · termios.h'),b('drivers','Device Drivers','uart.c · plic.c · virtio_disk.c')),'chip')+
  `<div class="bootrow"><div class="direct sky">${arrow()}<div><strong>MMIO</strong><small>${t('Runtime','Khi vận hành')}</small><strong>IRQ</strong></div>${arrow('up')}</div>${group(t('Firmware and startup','Firmware và khởi động'),t('Boot only','Chỉ lúc khởi động'),'gold',
    '<div class="bootpath">'+b('firmware','QEMU Boot ROM','-bios none')+arrow('right')+b('boot',t('xv6 startup','Mã khởi động xv6'),'entry.S · start.c · M-mode')+'</div>','pulse')}</div>`+
  group('Hardware',t('Emulated by QEMU virt','Máy ảo QEMU virt'),'sky',
   row(b('cpu','CPU','RISC-V'),b('ram','RAM','128 MiB'),b('uart','UART0','IRQ 10'),b('plic','PLIC',t('Interrupt controller','Interrupt Controller')),b('disk','VirtIO',t('Disk · IRQ 1','Đĩa · IRQ 1'))),'chip'),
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
