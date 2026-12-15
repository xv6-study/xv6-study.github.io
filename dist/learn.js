import {enter,reveal} from './ui-motion.js'
import {termDiagrams, diagramFigure, bindDiagrams} from './term-diagrams.js'
import {revision} from './sources.js'
import {icon} from './icons.js'
export const base='https://github.com/kudohieu1209/hedieuhanh-hust/blob/'+revision+'/'
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noreferrer">${label}</a>`
const git=(p,label)=>link(base+p,label||p.split('#')[0])
export const terms=[
 ['Registers','Register là nơi CPU hoặc thiết bị giữ dữ liệu, trạng thái hay cấu hình. Trong CPU RISC-V, a0 là General-Purpose Register (GPR) và scause là Control and Status Register (CSR). UART có các Device Register như RHR và THR. Chọn nhóm bên dưới để xem giá trị và mã nguồn.', 'kernel/trap/trap.c#L194-L219','registers'],
 ['MMIO (Memory-Mapped I/O)','MMIO là cách CPU truy cập thiết bị bằng lệnh load hoặc store. Phần cứng chuyển truy cập tại một địa chỉ đã ánh xạ đến thiết bị tương ứng. Ví dụ, đọc địa chỉ 0x10000000 lấy byte từ RHR, còn ghi vào cùng địa chỉ sẽ gửi byte qua THR khi DLAB = 0. Đọc thanh ghi có thể làm thay đổi trạng thái thiết bị.', 'kernel/drivers/uart.c#L14-L39','mmio'],
 ['UART và FIFO','UART là bộ thu phát nối tiếp bất đồng bộ. QEMU mô phỏng UART tương thích 16550 cho máy virt. FIFO là hàng đợi bên trong thiết bị. RHR cho phép lấy byte đầu, LSR[0] cho biết có byte, IER[0] cho phép ngắt nhận, FCR dùng để cấu hình FIFO. UART Driver trong uart.c còn xử lý cả ngắt truyền.', 'kernel/drivers/uart.c#L48-L74','fifo'],
 ['PLIC và IRQ','PLIC tiếp nhận yêu cầu ngắt từ các thiết bị và chọn nguồn đủ điều kiện theo ưu tiên, mặt nạ cho phép và ngưỡng của từng hart (luồng thực thi phần cứng RISC-V). UART0 dùng IRQ 10. Đọc PLIC_SCLAIM nhận ID và xóa pending tương ứng. Ghi lại ID báo đã phục vụ xong. Với hart 0, địa chỉ này là 0x0c201004.', 'kernel/drivers/plic.c#L11-L47','plic'],
 ['Hardware Interrupt','Ngắt phần cứng là một sự kiện bất đồng bộ có thể làm CPU tạm ngừng luồng lệnh đang chạy. Ví dụ UART báo có dữ liệu khi chương trình khác đang tính toán. PLIC báo ngắt ngoài, CPU xét quyền cho phép ngắt. Mã 9 trong scause cho biết loại ngắt, còn ID 10 từ PLIC cho biết thiết bị.', 'kernel/trap/trap.c#L194-L219','irq'],
 ['M-mode, S-mode và U-mode','Đây là ba chế độ đặc quyền do kiến trúc RISC-V định nghĩa; CPU thực thi và QEMU mô phỏng chúng. xv6 không tạo ra các mode mà điều khiển lúc chuyển mode. M-mode (Machine) có quyền cao nhất: start.c cấu hình CPU lúc khởi động rồi dùng mret chuyển sang S-mode. S-mode (Supervisor) là chế độ kernel chạy bình thường, ví dụ khi xử lý read(). U-mode (User) là chế độ ứng dụng như cat chạy với quyền hạn chế. Khi cat gọi read(), ecall đưa CPU vào kernel ở S-mode; sret trả CPU về U-mode. Đây là chế độ của CPU, không phải các chế độ Cooked, Raw và No-Echo của terminal.','kernel/boot/start.c#L13-L33','privilege'],
 ['Trap','Trap là cơ chế CPU chuyển đến mã xử lý khi có ngắt hoặc ngoại lệ. Với trap vào S-mode, sepc giữ địa chỉ lệnh liên quan, scause cho biết nguyên nhân và stvec trỏ tới điểm vào. kernelvec và uservec lưu ngữ cảnh trước khi gọi mã C. Ngắt UART và lệnh ecall đều có thể gây trap, với nguyên nhân khác nhau.', 'kernel/trap/trap.c#L37-L71','trap'],
 ['TTY Layer và console.c','TTY là lớp phần mềm quản lý terminal. Trong dự án này, console.c vừa đăng ký các thao tác thiết bị qua devsw, vừa giữ trạng thái và xử lý đầu vào của từng TTY. UART Driver nằm ở uart.c. Hai TTY dùng chung UART0, mỗi TTY có Input Buffer, cờ và nhóm tiền cảnh riêng. Ctrl+T đổi cons.active.', 'kernel/tty/console.c#L278-L325','tty'],
 ['Line Discipline','Line Discipline quy định cách TTY xử lý ký tự nhập vào. ICANON cho phép sửa và chốt dòng. ECHO điều khiển việc phản hồi ký tự ra màn hình. ISIG biến Ctrl+C và Ctrl+Z thành tín hiệu gửi tới nhóm tiền cảnh. Ở Raw, ba cờ đều tắt nhưng consoleintr() vẫn dành riêng Ctrl+T và Ctrl+P trước khi vào nhánh Raw.', 'kernel/tty/console.c#L285-L374','discipline'],
 ['Input Buffer','Buffer (bộ đệm) là vùng nhớ giữ dữ liệu tạm thời. Trong TTY, Input Buffer (bộ đệm đầu vào) giữ các byte nhận từ UART. Mảng buf[128] hoạt động như một Ring Buffer (bộ đệm vòng). r là chỉ số byte tiếp theo để đọc, w là ranh giới cuối của phần đã chốt và e là vị trí sẽ thêm ký tự. Đoạn [r, w) đọc được, đoạn [w, e) còn sửa được. Với chỉ số i, ô vật lý là i % 128. Output Buffer (bộ đệm đầu ra) nằm ở obuf[2048] và giữ dữ liệu ghi ra terminal đang ẩn.', 'kernel/tty/console.c#L38-L63','buffer'],
 ['Cooked, No-Echo và Raw','Cooked bật cả ba cờ. No-Echo chỉ tắt ECHO. Cả hai có thể chốt dữ liệu khi xuống dòng, gặp Ctrl+D hoặc khi Input Buffer đầy. Raw vẫn đi qua buf nhưng cập nhật w = e ngay và đánh thức bên đọc. read() có thể lấy nhiều byte nếu đã có sẵn và ứng dụng yêu cầu đủ dài.', 'kernel/tty/termios.h#L7-L16','modes'],
 ['System Call · read()','Chương trình thực hiện lời gọi hệ thống read(0, buf, n). Mã do usys.pl sinh nạp SYS_read = 5 vào a7 rồi chạy ecall. CPU đặt scause = 8 cho ecall từ U-mode. usertrap() gọi syscall(), sau đó sys_read() gọi fileread(). Với fd 0 trỏ vào console, devsw chọn consoleread(). Kernel chép dữ liệu từ Input Buffer vào User Buffer của ứng dụng và trả số byte trong a0.', 'kernel/fs/sysfile.c#L68-L80','read'],
 ['sleep() và wakeup()','Khi r bằng w và chưa đọc được byte nào, tiến trình đăng ký chờ trên địa chỉ &t->r, thả khóa rồi ngủ. Khi có dữ liệu, wakeup() đưa tiến trình đang ngủ về RUNNABLE. Bộ lập lịch quyết định lúc chạy tiếp. Chỉ khi đó tiến trình mới kiểm tra lại điều kiện và chép dữ liệu.', 'kernel/proc/proc.c#L632-L666','sleep'],
 ['Foreground Process Group · fgpgid','fgpgid lưu ID của nhóm tiến trình tiền cảnh. consoleread() kiểm tra pgid của bên đọc. Nếu đã đặt fgpgid và nhóm đọc khác nhóm tiền cảnh, nhánh thông thường gửi SIGTTIN cho cả nhóm đọc và kiểm tra dừng. Nếu đã đọc một phần, nó trả số byte đó. Nếu bỏ qua SIGTTIN và chưa đọc gì, nó trả -1.', 'kernel/tty/console.c#L132-L145','fg']
]
export const termsEn=[
 ['Registers','A register holds data, status or configuration in a CPU or device. On RISC-V, a0 is a general-purpose register (GPR) and scause is a control and status register (CSR). RHR and THR belong to the UART. Select a group below to inspect its values and source code.'],
 ['MMIO (Memory-Mapped I/O)', 'With memory-mapped I/O, a load or store at a mapped address reaches the device. When DLAB = 0, reading 0x10000000 takes a byte from RHR and writing to that same address sends a byte through THR. Reading a register can change device state.'],
 ['UART and FIFO', 'A Universal Asynchronous Receiver/Transmitter handles serial data. QEMU emulates a 16550-compatible UART. Its receive FIFO queues bytes in arrival order. RHR delivers the oldest byte, LSR[0] indicates available data, IER[0] enables receive interrupts and FCR configures the FIFO. uart.c also handles transmit interrupts.'],
 ['PLIC and interrupt requests (IRQ)', 'The Platform-Level Interrupt Controller selects eligible interrupt sources by priority, enable mask and threshold for each RISC-V hardware thread (hart). UART0 uses IRQ 10. Reading PLIC_SCLAIM claims an ID and clears its pending bit. Writing that ID back completes service. Hart 0 uses 0x0c201004.'],
 ['Hardware Interrupt', 'An asynchronous event can interrupt the CPU while it runs unrelated code. When the UART receives data, the PLIC can signal an external interrupt. The CPU checks interrupt enables. The interrupt bit and cause code 9 in scause identify a supervisor external interrupt. The PLIC claim ID 10 identifies UART0.'],
 ['M-mode, S-mode and U-mode','RISC-V defines these CPU privilege modes and QEMU emulates them. xv6 does not create the modes; it controls when the CPU changes mode. Machine mode has the highest privilege; start.c configures the CPU at boot and uses mret to enter Supervisor mode. The kernel runs in Supervisor mode. Applications such as cat run with restricted privileges in User mode. A read() uses ecall to enter the kernel in Supervisor mode, and sret resumes User mode. These CPU modes are separate from the terminal modes Cooked, Raw and No-Echo.'],
 ['Trap', 'A trap transfers control to a handler for an interrupt or exception. On entry to S-mode, sepc holds the relevant instruction address, scause identifies the cause and stvec points to the trap vector. kernelvec or uservec saves context before calling C code. A UART interrupt and an ecall have different trap causes.'],
 ['TTY Layer and console.c', 'The TTY layer manages terminals in software. console.c registers device operations in devsw and handles input and state for each terminal. The low-level driver lives in uart.c. Two TTYs share UART0 and have separate buffers, flags and foreground process groups. Ctrl+T changes cons.active.'],
 ['Line Discipline', 'The line discipline decides how to process received characters. ICANON enables line editing and commit rules. ECHO displays input. ISIG turns Ctrl+C and Ctrl+Z into foreground group signals. Raw clears all three flags. This project still handles Ctrl+T and Ctrl+P before the Raw branch in consoleintr().'],
 ['Input Buffer', 'A buffer stores data temporarily. The TTY uses buf[128] as a ring buffer for bytes received from the UART. r is the next read position, w marks the end of committed input and e is the next insertion position. Bytes in [r, w) are readable and bytes in [w, e) are editable. Slot i wraps at i % 128. The Output Buffer, obuf[2048], holds writes to a hidden terminal.'],
 ['Cooked, No-Echo and Raw modes', 'Cooked enables all three flags. No-Echo clears ECHO. Both commit input on newline, Ctrl+D or a full buffer. Raw writes to buf, immediately sets w = e and wakes readers. A read() can return several available bytes if the application requests them.'],
 ['System Call · read()', 'The program calls read(0, buf, n). A stub generated by usys.pl loads SYS_read = 5 into a7 and executes ecall. A U-mode ecall sets scause to 8. usertrap() invokes syscall(), then sys_read() calls fileread(). For a console descriptor, devsw dispatches to consoleread(). The kernel copies data to the caller and returns the count in a0.'],
 ['sleep() and wakeup()', 'When r equals w and no bytes have been read, the process sleeps on &t->r and releases the lock. Once input is committed, wakeup() makes the sleeping reader RUNNABLE. The scheduler chooses when it runs again. The reader then rechecks the condition and copies available data.'],
 ['Foreground Process Group · fgpgid', 'consoleread() checks the reader’s pgid. When fgpgid is set and the groups differ, the usual path sends SIGTTIN to the reading group and checks for a stop. A partial read returns its byte count. If the process ignores SIGTTIN and has read nothing, the call returns -1.']
]
const fold=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
const keywords=terms.map(([title,body,path],i)=>fold([title,body,path,...termsEn[i]].join(' ')))
export function renderGlossary(el,registerIndex){
 const others=el.querySelector('#otherTerms')
 el.lang='vi'
 const heading=el.querySelector('.heading')
 const install=heading.querySelector('#installApp')
 heading.innerHTML=`<h1>Thuật ngữ</h1><label class="term-search">${icon('search')}<input type="search" id="search" placeholder="Tìm thuật ngữ…" aria-label="Tìm thuật ngữ"></label>
  <button id="theme" type="button" role="switch" aria-label="Giao diện tối" aria-checked="false">${icon('sun')}${icon('moon')}</button>`
 if(install)heading.insertBefore(install,heading.querySelector('#theme'))
 const diagrams=termDiagrams('vi')
 function content(i,definition){
  const [,,path,id]=terms[i]
  const diagram=diagrams[id]
  return diagramFigure(id,diagram)+
    `<p>${definition}</p><div class="term-links">${git(path)}<a href="#so-do/${diagram.target}">${icon('tree',16)}Xem sơ đồ khối</a></div>`
 }
 const [title,body]=terms[0]
 const panel=el.querySelector('#registerPanel')
 panel.querySelector('summary').innerHTML=`<span>${title}</span><small>UART · PLIC · CSR · GPR</small>${icon('down')}`
 panel.querySelector('#registerIntro').innerHTML=content(0,body)
 others.innerHTML=terms.slice(1).map(([heading,definition],i)=>
  `<details class="box"><summary>${heading}${icon('down')}</summary>${content(i+1,definition)}</details>`
 ).join('')
 bindDiagrams(el,diagrams)
 for(const details of others.querySelectorAll('details')){
  details.ontoggle=()=>{
   if(!details.open||el.hidden)return
   enter(details.querySelector('figure'))
   reveal(details,380)
  }
 }
 const empty=el.querySelector('#empty')
 empty.textContent='Không có thuật ngữ phù hợp.'
 const input=el.querySelector('input'), list=[panel,...others.querySelectorAll('details')]
 const registerWords=fold([...registerIndex.keys()].join(' ')+' UART PLIC CSR GPR Thanh ghi')
 input.oninput=()=>{
  const q=fold(input.value.trim())
  list.forEach((d,i)=>{d.hidden=!keywords[i].includes(q)&&!(i===0&&registerWords.includes(q))})
  empty.hidden=list.some(d=>!d.hidden)
 }
 input.oninput()
}
export const scope=`<p>Mô hình minh họa dựa trên nhánh main của ${git('README.md','hedieuhanh-hust')}, commit ${git('DESIGN.md',revision.slice(0,7))}. Trang tính trạng thái bằng JavaScript, không chạy máy ảo hoặc đo thanh ghi trực tiếp.</p>
<h3>Cách thử</h3><p>Chọn phím rồi bấm ▶ để tự chạy hoặc ⏭ để sang bước tiếp. Nhấn một thành phần để xem ngay bước đó. Sau bước cuối, chọn phím tiếp theo để giữ dòng đang soạn. Đổi chế độ hoặc Đặt lại sẽ bắt đầu phiên trống.</p>
<h3>Giả định</h3><p>Chỉ xét tty0, một tiến trình tiền cảnh có fd 0 trỏ tới console và đã chờ trong read(). Ứng dụng ttydemo đọc tối đa 127 byte ở Cooked, 64 byte ở No-Echo hoặc 1 byte ở Raw. fd 1 cũng trỏ đến tty0. Mô hình bỏ qua thông báo khởi động và lời nhắc nhập của ttydemo. No-Echo kết thúc sau một lượt đọc. Khi chương trình thoát, phím tiếp theo bắt đầu phiên mới. Shell thật trong ${git('user/sh.c#L461-L470','sh.c')} dùng Raw khi sửa dòng.</p>
<p>Giả định một byte ASCII mỗi ngắt, không có tranh chấp, ngắt ngoài được bật và tiến trình đọc được chạy sau plic_complete(). Trên máy nhiều hart, thứ tự lập lịch có thể khác. Một lần ngắt thật cũng có thể xử lý nhiều byte.</p>
<h3>Quy ước trên sơ đồ</h3><p>Các đường nối biểu diễn thứ tự sự kiện. Phím A mẫu tạo chữ thường a, Enter gửi CR, Backspace gửi DEL. Terminal dùng chữ tím cho echo và xanh lá cho đầu ra ứng dụng. Ctrl+D được echo thành byte 0x04 nên Terminal không in gì, giống máy thật. Một đợt xuất có thể gộp nhiều lần đọc và ghi. Các bước 9 đến 14 chỉ hiện khi ứng dụng có kết quả để xử lý. Nhánh UART TX mô tả chiều phát của cùng UART đã nhận phím. Bước 6 tách thao tác ghi THR và cập nhật màn hình cho dễ quan sát. Trong nhánh Kernel Echo, mũi tên liền chỉ đường đi của byte đến UART TX rồi Terminal. Mũi tên nét đứt “return” cho biết CPU quay về consputc() rồi tiếp tục chạy consoleintr() trong TTY Layer. Thời điểm màn hình thực sự vẽ ký tự có thể muộn hơn vì kernel không chờ màn hình. Dòng minh họa gom các byte xóa cùng một thao tác. Dữ liệu trong Input Buffer và các ô theo dõi vẫn hiển thị khi tắt echo. Không nhập mật khẩu thật.</p>
<p>${git('kernel/tty/termios.h','TTY Flags')} · ${git('kernel/tty/console.c','console.c')} · ${link('xv6-license.txt','Giấy phép xv6')}</p>`
