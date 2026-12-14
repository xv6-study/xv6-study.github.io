// Each entry points at a source range in the same commit as the simulator.
export const kernelUnits={}
function add(id,tone,en,vi,sub,refs,description,example,detail,caseText){
 kernelUnits[id]={tone,sub,refs,en:[en,description,example],vi:[vi,detail,caseText]}
}
add('kProc','green','Process & Signal','Tiến trình và tín hiệu','proc.c · pgid','proc.c:727-751 proc.h:86-98 proc.c:806-829 proc.c:438-450 console.c:132-145 console.c:304-315',
 'A process carries its group ID in pgid. The TTY stores the foreground group separately in fgpgid. A negative argument to ksignal() targets a group.',
 'Ctrl+Z requests a stop. stopcheck() can put the process into STOPPED and its parent can observe that with WUNTRACED.',
 'Mỗi tiến trình có pgid. TTY lưu nhóm tiền cảnh trong fgpgid. Đối số âm của ksignal() cho phép gửi tín hiệu tới cả nhóm.',
 'Ctrl+Z yêu cầu dừng. stopcheck() có thể chuyển tiến trình sang STOPPED. Tiến trình cha theo dõi qua waitpid với WUNTRACED.')
add('kMem','green','Memory Management','Quản lý bộ nhớ','vm.c · kalloc.c','vm.c:345-364 vm.c:383-401 kalloc.c:21-31 riscv.h:244-249 riscv.h:389-393 console.c:169-188',
 'xv6 uses Sv39 page tables and 4 KiB pages. The kernel checks user addresses when transferring bytes through copyin and copyout.',
 'A console read copies committed input from kernel RAM to the buffer supplied by the application.',
 'xv6 dùng bảng trang Sv39 và trang 4 KiB. Kernel kiểm tra địa chỉ người dùng khi chép byte bằng copyin và copyout.',
 'Khi đọc console, kernel chép phần đã chốt từ RAM của TTY sang vùng nhớ mà chương trình cung cấp.')
add('kTrap','violet','Trap Entry','Tiếp nhận trap','usertrap · kerneltrap','trap.c:38-70 trap.c:82-93 trap.c:141-162 trampoline.S:81-100 kernelvec.S:31-42',
 'stvec selects the entry vector. A trap from user mode reaches usertrap(). A trap from kernel mode reaches kerneltrap(). The handler checks scause.',
 'An ecall from U-mode enters the syscall dispatcher. For an interrupt the kernel calls devintr(). stopcheck() is a separate check in usertrap().',
 'stvec trỏ tới mã vào trap. Trap từ U-mode đi tới usertrap(), từ S-mode đi tới kerneltrap(). Kernel đọc scause để phân loại.',
 'ecall từ U-mode dẫn tới syscall(). Với ngắt, kernel gọi devintr(). usertrap() còn có bước kiểm tra stopcheck() riêng.')
add('kSys','violet','System Call Dispatcher','Điều phối syscall','syscall.c · a7','syscall.c:148-162 syscall.c:115-145 trap.c:54-69 user/usys.pl:14-30',
 'syscall() reads the call number from the saved a7, looks up syscalls[] and puts the return value in a0.',
 'read, write and ioctl have different handlers. A UART interrupt can arrive while a reader is asleep.',
 'syscall() đọc số hiệu trong a7 đã lưu, tra bảng syscalls[] và đặt kết quả trả về vào a0.',
 'read, write và ioctl có hàm xử lý riêng. Ngắt UART có thể đến trong khi tiến trình gọi read đang ngủ.')
add('kFile','violet','File / Device Interface','File / Device Interface','sysfile.c · file.c · devsw','file.c:117-141 file.c:143-163 file.c:107-113 sysfile.c:68-80 sysfile.c:82-95 sysfile.c:533-547 console.c:388-393',
 'The file descriptor selects a struct file. Its type routes reads and writes to a pipe, an inode or a device. Only a device with an ioctl handler accepts ioctl here.',
 'For a console, the major number selects devsw[CONSOLE] and the minor number identifies tty0 or tty1.',
 'Từ số fd, kernel tìm struct file. Kiểu File quyết định read và write đi tới pipe, inode hay thiết bị. ioctl chỉ dùng được với thiết bị có hàm ioctl.',
 'Với console, major chọn devsw[CONSOLE], còn minor xác định tty0 hay tty1.')
add('kTTY','sky','TTY Layer','Lớp TTY','console.c · lflag','console.c:38-63 console.c:132-145 console.c:304-315 console.c:353-370 console.c:87-106 console.c:210-241 console.c:388-393',
 'console.c manages two terminals. Each has buffers, input flags and a foreground process group. New bytes from the UART go to the active TTY.',
 'For a read, the TTY compares the process pgid with fgpgid. With ISIG enabled, Ctrl+C sends SIGINT to the foreground group if set.',
 'console.c quản lý hai terminal. Mỗi terminal có Buffer, cờ nhập và nhóm tiền cảnh riêng. Byte mới từ UART đi vào TTY đang hoạt động.',
 'Khi đọc, TTY đối chiếu pgid với fgpgid. Nếu bật ISIG, Ctrl+C gửi SIGINT tới nhóm tiền cảnh đã đặt.')
add('kEcho','sky','Kernel Echo','Kernel echo','consputc()','console.c:353-363 console.c:25-36 console.c:247-252 uart.c:102-120',
 'When ECHO is set, consoleintr() can call consputc() inside the interrupt handler. The driver polls for TX readiness.',
 'A typed letter may be visible while read() still waits for Enter. Application output uses consolewrite() and uartwrite().',
 'Khi bật ECHO, consoleintr() có thể gọi consputc() trong lúc xử lý ngắt. Driver liên tục kiểm tra UART đã sẵn sàng phát chưa.',
 'Bạn có thể nhìn thấy ký tự khi read() vẫn chờ Enter. Dữ liệu do ứng dụng in đi qua consolewrite() và uartwrite().')
add('kUART','sky','UART Driver','Driver UART','uart.c · RHR / THR','uart.c:138-155 uart.c:122-133 uart.c:80-96 uart.c:102-120 console.c:93-106',
 'uartintr() reads incoming bytes and calls consoleintr(). For output, uartwrite() can sleep while uartputc_sync() polls the UART.',
 'RHR and THR share the same offset when DLAB is clear. A read receives a byte and a write sends one.',
 'uartintr() đọc byte nhận rồi gọi consoleintr(). Khi xuất, uartwrite() có thể ngủ chờ, còn uartputc_sync() liên tục kiểm tra trạng thái.',
 'Khi DLAB bằng 0, RHR và THR dùng chung độ lệch địa chỉ. Đọc để lấy byte, ghi để phát byte.')
add('kFS','gold','File System','File System','fs.c · log.c','fs.c:510-535 fs.c:544-570 log.c:203-232 file.c:143-163',
 'An inode identifies file data. readi() and writei() fetch blocks through bread(). The transaction log tracks modified blocks.',
 'Reading an ordinary file may reach the disk. Reading tty0 goes through the device table.',
 'Inode mô tả dữ liệu File. readi() và writei() lấy khối qua bread(). Nhật ký giao dịch theo dõi các khối thay đổi.',
 'Đọc File thường có thể cần truy cập đĩa. Đọc tty0 đi qua bảng thiết bị.')
add('kCache','gold','Buffer Cache','Buffer Cache','bio.c · bread()','bio.c:90-115 fs.c:510-535',
 'bread() obtains a cached block. A valid block can be returned immediately. A miss starts disk I/O.',
 'This cache holds disk blocks. The TTY input buffer holds typed bytes.',
 'bread() lấy khối trong Buffer. Nếu khối hợp lệ, kernel có thể trả ngay. Nếu thiếu dữ liệu, kernel yêu cầu đọc đĩa.',
 'Buffer Cache chứa khối đĩa. Input Buffer của TTY chứa byte người dùng nhập.')
add('kDisk','gold','VirtIO Disk Driver','Driver đĩa VirtIO','virtio_disk.c','virtio_disk.c:280-296 virtio_disk.c:301-332 virtio_disk.c:216-231 trap.c:199-219',
 'The driver posts a request and notifies the device through MMIO. virtio_disk_intr() processes completions and wakes waiters.',
 'This driver and the UART driver share the PLIC, with different interrupt IDs.',
 'Driver đưa yêu cầu vào hàng đợi và báo cho thiết bị qua MMIO. virtio_disk_intr() xử lý kết quả và đánh thức bên chờ.',
 'Driver đĩa và UART dùng chung PLIC nhưng có mã ngắt khác nhau.')
add('kPipe','green','IPC · Pipe','IPC · Pipe','pipe.c · 512 B','pipe.c:10-21 pipe.c:77-107 pipe.c:119-150 file.c:117-141',
 'A pipe transfers bytes between processes through a 512-byte buffer in memory. Readers can sleep on an empty pipe and writers on a full one.',
 'pipe I/O checks for pending stop requests. It does not need a device interrupt for each byte.',
 'Pipe chuyển byte giữa các tiến trình bằng Buffer 512 byte trong RAM. Bên đọc có thể ngủ khi pipe rỗng, bên ghi ngủ khi pipe đầy.',
 'Mã pipe kiểm tra yêu cầu dừng đang chờ. Mỗi byte đi qua pipe không cần ngắt thiết bị.')

add('kIRQ','violet','Interrupt Handling','Xử lý ngắt','trap.c · devintr()','trap.c:195-225 trap.c:54-70 trap.c:149-163',
 'devintr() decodes scause. Supervisor external interrupts and supervisor timer interrupts have separate cases.',
 'The PLIC supplies an external interrupt ID. The timer case goes straight to clockintr().',
 'devintr() đọc scause, phân biệt ngắt ngoài với ngắt định thời ở S-mode.',
 'PLIC cung cấp mã nguồn ngắt ngoài. Nhánh định thời gọi trực tiếp clockintr().')
add('kClock','violet','Timer Interrupt','Ngắt định thời','clockintr()','trap.c:174-187 trap.c:220-225 trap.c:82-93',
 'clockintr() schedules the next timer event. Hart 0 also increments ticks and wakes waiters.',
 'The interval is about 0.1 seconds in this setup. usertrap() checks stopcheck() separately.',
 'clockintr() hẹn lần ngắt tiếp theo. Hart 0 còn tăng ticks và đánh thức tiến trình đang chờ.',
 'Chu kỳ khoảng 0,1 giây với cấu hình này. stopcheck() được kiểm tra riêng trong usertrap().')
add('kExt','violet','External Interrupt','Ngắt ngoài','IRQ 10 / IRQ 1','trap.c:199-219 uart.c:138-155 virtio_disk.c:301-332',
 'The kernel claims one ID, calls uartintr() for 10 or virtio_disk_intr() for 1, then completes a nonzero ID.',
 'The interrupt ID identifies the device. UART data stays in the UART until the driver reads it.',
 'Kernel nhận ID, gọi uartintr() với 10 hoặc virtio_disk_intr() với 1, rồi báo hoàn tất cho ID khác 0.',
 'ID ngắt cho biết thiết bị nào cần xử lý. Byte phím vẫn ở UART cho tới khi driver đọc.')
add('kPlic','violet','PLIC Driver','Driver PLIC','plic.c · SCLAIM','plic.c:32-47 plic.c:11-30 memlayout.h:32-38',
 'plic.c configures sources for each hart. Reading the claim register claims an ID. Writing the same ID reports completion.',
 'The PLIC is a device emulated by QEMU. plic.c is guest kernel code that accesses it via MMIO.',
 'plic.c cấu hình nguồn ngắt cho từng hart. Đọc thanh ghi claim để nhận ID, ghi lại ID để báo xong.',
 'PLIC là thiết bị do QEMU mô phỏng. plic.c là mã của kernel truy cập thiết bị qua MMIO.')
add('hUART','sky','UART 16550A','UART 16550A','0x10000000','memlayout.h:20-23 uart.c:14-39 uart.c:63-72',
 'The serial device receives and transmits bytes. UART0 can signal the PLIC using source 10.',
 'The driver accesses registers using memory addresses. The IRQ line carries a request for attention.',
 'Thiết bị nối tiếp nhận và phát byte. UART0 có thể báo ngắt tới PLIC bằng nguồn số 10.',
 'Driver truy cập thanh ghi bằng địa chỉ bộ nhớ. Đường IRQ truyền yêu cầu xử lý ngắt.')
add('hDisk','gold','Virtual Disk','Đĩa ảo','0x10001000','memlayout.h:24-28 virtio_disk.c:280-296 trap.c:203-209',
 'QEMU exposes a VirtIO block device. The address is the base of its register interface.',
 'The disk signals completion on IRQ 1. The driver retrieves results from the VirtIO queue.',
 'QEMU cung cấp thiết bị khối VirtIO. Địa chỉ trên sơ đồ là địa chỉ cơ sở của vùng thanh ghi.',
 'Đĩa báo hoàn thành qua IRQ 1. Driver lấy kết quả từ hàng đợi VirtIO.')
add('hTimer','violet','Timer','Bộ định thời','Sstc · stimecmp','start.c:53-66 trap.c:174-187 trap.c:220-225',
 'The Sstc extension allows supervisor code to set stimecmp. The timer signals the hart directly.',
 'A timer interrupt needs no PLIC claim or completion.',
 'Phần mở rộng Sstc cho phép mã S-mode đặt stimecmp. Bộ định thời báo ngắt trực tiếp tới hart.',
 'Ngắt định thời không cần thao tác claim hay complete qua PLIC.')
add('hPLIC','violet','PLIC','PLIC','0x0C000000','memlayout.h:32-38 plic.c:11-30 trap.c:199-219',
 'The interrupt controller routes eligible external interrupts to the CPU according to priority, enable bits and threshold.',
 'Both UART0 and VirtIO feed the PLIC. The external interrupt arrives at the hart before software claims the source ID.',
 'Bộ điều khiển ngắt chuyển yêu cầu ngắt ngoài đủ điều kiện tới CPU theo độ ưu tiên, bit cho phép và ngưỡng.',
 'UART0 và VirtIO đều nối tới PLIC. Hart nhận ngắt ngoài trước khi phần mềm đọc ID nguồn ngắt.')
add('hCPU','violet','CPU Harts','Các hart CPU','RISC-V 64','Makefile:183-190 trap.c:38-57 trap.c:141-162 start.c:26-38',
 'A hart is a hardware execution context. When a trap is taken, the CPU records its cause and transfers control through stvec.',
 'The Makefile defaults to three harts and 128 MiB of RAM. CPUS can be overridden.',
 'Hart là một ngữ cảnh thực thi phần cứng. Khi nhận trap, CPU lưu nguyên nhân và chuyển điều khiển theo stvec.',
 'Makefile mặc định dùng ba hart và RAM 128 MiB. Có thể đổi số hart qua biến CPUS.')

// Ordered events, each with an explicit relation and source block.
const trap=['kTrap','stvec','trap']
const irq=['kIRQ','devintr()','call']
const claim=['kPlic','plic_claim()','call']
const complete=['kPlic','plic_complete()','call',0]
const external=(disk=false)=>[
 [disk?'hDisk':'hUART'],['hPLIC',disk?'IRQ 1':'IRQ 10','irq'],['hCPU','SEIP','irq'],trap,irq,
 ['kExt','scause = 0x8000000000000009','state'],claim,['hPLIC','SCLAIM','mmio'],['kExt',disk?'ID 1':'ID 10','state'],
 disk?['kDisk','virtio_disk_intr()','call',1]:['kUART','uartintr()','call'],
 ...(disk?[]:[['hUART','RHR','mmio',1],['kUART','uartgetc()','resume',1],['kTTY','consoleintr(c)','call',3]]),
 ['kExt','devintr()','resume'],complete,['hPLIC','SCLAIM','mmio']
]
const sys=(f,i)=>[['kTrap','ecall','trap',0],['kSys','syscall()','call'],['kFile','sys_'+f+'()', 'call',i]]
export const paths={
 uart:['UART interrupt','Ngắt UART',external()],
 disk:['Disk interrupt','Ngắt đĩa',external(true)],
 timer:['Timer interrupt','Ngắt định thời',[['hTimer'],['hCPU','STIP','irq'],trap,irq,['kClock','clockintr()','call'],['hTimer','stimecmp','csr',1]]],
 read:['read() · TTY','read() · TTY',[...sys('read',3),['kTTY','fileread() · consoleread()','call',1],['kProc','pgid / fgpgid','state',4],['kMem','either_copyout()','call',5]]],
 write:['write() · TTY','write() · TTY',[...sys('write',4),['kTTY','filewrite() · consolewrite()','call',4],['kUART','uartwrite()','call',2],['hUART','THR','mmio',1]]],
 ioctl:['ioctl() · TTY','ioctl() · TTY',[...sys('ioctl',5),['kFile','fileioctl() · FD_DEVICE','call',2],['kTTY','consoleioctl()','call',5]]],
 echo:['Kernel echo','Kernel echo',[['kUART'],['kTTY','consoleintr(c)','call',3],['kEcho','ECHO · consputc()','call',1],['kUART','uartputc_sync()','call',3],['hUART','THR','mmio',1]]],
 signal:['Ctrl+C / Ctrl+Z','Ctrl+C / Ctrl+Z',[['kUART'],['kTTY','consoleintr(c) · ISIG','call',2],['kProc','ksignal(-fgpgid, sig)','call']]],
 file:['File read · cache miss','Đọc File · thiếu khối',[...sys('read',3),['kFS','readi()','call'],['kCache','bread()','call'],['kDisk','virtio_disk_rw()','call'],['hDisk','QUEUE_NOTIFY','mmio',1]]],
 pipe:['Pipe read','Đọc pipe',[...sys('read',3),['kPipe','piperead()','call',2]]]
}


// Separate the structural overview from ordered event traces. All text is
// from the fixed source catalog. Connectors have their own grid rows.
const types={call:['Call','Gọi hàm'],mmio:['MMIO','MMIO'],irq:['IRQ','Ngắt'],trap:['Trap','Trap'],csr:['CSR','CSR'],state:['Check / data','Kiểm tra / dữ liệu'],resume:['Return','Trở lại']}
export function kernelDiagram(lang,b,icon,focus=''){
 const en=lang==='en', t=(a,v)=>en?a:v
 const unit=(id,sub)=>{const x=kernelUnits[id];return b(id,x[lang][0],sub||x.sub,'kBlock '+x.tone)}
 const label=(title,sub)=>`<div class="kHeader">${title}<span>${sub}</span></div>`
 const line=(caption='',c='')=>`<div class="kLine ${c}"><i aria-hidden="true"></i>${caption?'<span>'+caption+'</span>':''}</div>`
 const choose=`<div class="kChoose"><label for="kRoute">${icon('route',17)}${t('Trace a path','Xem luồng')}</label>
 <label class="select"><select id="kRoute"><option value="">${t('Architecture overview','Kiến trúc tổng quan')}</option>${Object.entries(paths).map(([id,path])=>`<option value="${id}" ${id===focus?'selected':''}>${path[en?0:1]}</option>`).join('')}</select>${icon('down')}</label></div>`
 if(Object.hasOwn(paths,focus)){
  const path=paths[focus][2]
  return choose+`<div class="kTrace">${path.map(([key,edge,kind,index=0],i)=>{
   const x=kernelUnits[key]
   return `<div class="kEvent" data-ref="${index}">${edge?line(t(...types[kind])+' · '+edge,kind):''}
   ${b(key,x[lang][0],x.sub,'kBlock '+x.tone)}
   <span class="kSpace">${key.startsWith('h')?'Hardware':'Kernel'}</span></div>`
  }).join('')}</div><button class="kBack" data-overview>${icon('layers',16)}${t('Back to overview','Về tổng quan')}</button>`
 }
 const branch=(tag,content)=>`<div class="kBranch">${line(tag)}${content}</div>`
 return choose+`<div class="kBoard">
 <section class="kKernel">
  ${label('xv6-riscv · Kernel','S-mode')}
  <div class="kTop">${unit('kProc')}${unit('kMem')}${unit('kTrap')}</div>
  <div class="kMain">
    <div class="kIO"><div class="kTag">ecall · U-mode</div>
     ${unit('kSys')}${line('read / write / ioctl')}${unit('kFile')}
     <div class="kBranches">
      ${branch('FD_DEVICE',unit('kTTY')+line('ECHO')+unit('kEcho')+line('uartputc_sync')+unit('kUART'))}
      ${branch('FD_INODE',unit('kFS')+line('bread()')+unit('kCache')+line(t('Cache miss','Thiếu khối'))+unit('kDisk'))}
      ${branch('FD_PIPE',unit('kPipe')+`<div class="kAside">${t('In memory','Trong RAM')}<small>piperead()<br>pipewrite()</small></div>`)}
     </div>
    </div>
    <div class="kInterrupts"><div class="kTag">scause · Interrupt</div>${unit('kIRQ')}<div class="kCases">
     ${branch('STIP',unit('kClock'))}
     ${branch('SEIP',unit('kExt')+line('claim / complete')+unit('kPlic'))}
    </div></div>
  </div>
 </section>
 <div class="kBoundary"><span>MMIO · ${t('register access','truy cập thanh ghi')}</span><span>IRQ · ${t('interrupt request','yêu cầu ngắt')}</span></div>
 <section class="kHardware">
  ${label('QEMU virt · Hardware','128 MiB RAM')}
  <div class="kSources">${unit('hUART')}${unit('hDisk')}</div>
  <div class="kIrqs">${line('IRQ 10','irq')}${line('IRQ 1','irq')}</div>
  <div class="kSinks">${unit('hPLIC')}${unit('hTimer')}${line('SEIP','irq')}${line('STIP','irq')}</div>
  ${unit('hCPU','RISC-V 64 · 3 harts ('+t('default','mặc định')+')')}
  <div class="kReentry">${t('CPU trap entry via stvec','CPU vào trap qua stvec')} · usertrap() / kerneltrap()</div>
 </section></div>`
}
