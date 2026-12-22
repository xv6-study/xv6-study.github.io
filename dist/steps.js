import {byteText,display,keyText,hex} from './model.js'
import {repoPath} from './paths.js'
export const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const span=(p,a,b,h=a,j=h)=>[repoPath(p),a,b,h,j]
const con=(...args)=>span('console.c',...args)
const short=x=>x.length>19?x.slice(0,16)+'…':x
export const names=['Keyboard','UART RX','PLIC','CPU','UART Driver','TTY Layer','Input Buffer','read()']
// Diagram order. The Trap Handler is part b of step 4, so later steps keep their numbers.
export const nodes=[1,2,3,4,'trap',5,6,7,8]
export const nodeName=id=>id==='trap'?'Trap Handler':names[id-1]
export function lesson(frame,prior,byte,step){
  const {s,op,m,results}=frame
  const handling=step>4||frame.phase==='trap'
  const {kind,c,commit,add,erase,full}=op
  const key=esc(keyText(byte)), ch=byteText(byte), value=hex(byte)
  const repr=byte===32?"' '":byte>=33&&byte<127?"'"+ch+"'":ch
  const raw=!m.canon, control=byte===3||byte===4||byte===21||byte===23||byte===127
  // One value per entry of nodes.
  const values=[
    repr+' · '+value,
    step===1?'RX trống':step<=4?'RHR = '+value:'RX trống',
    step<3?'IRQ 10':!handling?'Pending 10':step<7?'Claim = 10':'Complete 10',
    step===4&&!handling?'scause = 9':'RISC-V',
    !handling||step>6?'devintr()':'IRQ = 10',
    step<5?'uart.c':step<7?'c = '+value:'uartintr()',
    step<6?'console.c':raw?'Raw':m.echo?'Cooked':'No-Echo',
    (s.e-s.r)+' / 128 byte',
    !frame.wokeReader?'SLEEPING':step===7?'RUNNABLE':results[0].length+' byte'
  ]
  if(step>8)return outputLesson(frame,step,values)
  const item=(title,body,label,facts,refs,note)=>({values,title,body,label,facts,refs,note})
  if(step===1){
    const input=byte===13?'Mô hình dùng mã CR cho Enter. Terminal trên máy chủ gửi một byte':byte===127?'Mô hình dùng mã DEL cho Backspace. Terminal trên máy chủ gửi một byte':control?'Terminal trên máy chủ mã hóa tổ hợp phím thành byte điều khiển':'Terminal trên máy chủ mã hóa ký tự <code>'+esc(repr)+'</code> thành byte'
    return item('Nhấn phím '+key,input+' <code>'+value+'</code>. QEMU nhận byte này và chuyển đến cổng nối tiếp ảo của máy RISC-V.','Dữ liệu đầu vào',
      [['Ký tự',repr],['ASCII (thập phân)',String(byte)],['Hex (thập lục phân)',value],['Nhị phân',byte.toString(2).padStart(8,'0').replace(/(.{4})/,'$1 ')]],
      [span('Makefile',176,186,180),span('memlayout.h',18,26,21,22),span('user/ttydemo.c',24,64,raw?59:m.echo?32:48),span('user/sh.c',456,475,461,466)],
      'Tùy chọn -nographic nối cổng serial ảo với console máy chủ. Giá trị phím là đầu vào minh họa.')
  }
  if(step===2)return item('UART nhận byte','Byte <code>'+value+'</code> nằm trong RX FIFO của UART 16550A. Bit 0 của <code>LSR</code> bật. Vì ngắt nhận đã được cho phép, UART yêu cầu ngắt số 10.','UART Registers',
    [['RHR · byte chờ đọc',value],['LSR[0] · RX_READY','1'],['IER[0] · RX_ENABLE','1'],['Địa chỉ RHR','0x10000000']],
    [span('uart.c',14,39,25,29),span('uart.c',63,74,68,71),span('memlayout.h',18,23,21,22)],
    'RHR đọc ở UART0 + 0, LSR ở UART0 + 5. QEMU mô phỏng thiết bị. uart.c truy cập nó qua MMIO.')
  if(step===3)return item('PLIC báo External Interrupt','PLIC ghi nhận <code>IRQ 10</code> đang chờ. Độ ưu tiên 1 vượt ngưỡng 0, nên PLIC báo cho CPU. Byte <code>'+value+'</code> vẫn nằm ở UART.','Trạng thái PLIC',
    [['IRQ Source','UART0_IRQ = 10'],['Pending[10]','1'],['Enable[10]','1'],['Priority / Threshold','1 / 0']],
    [span('plic.c',11,30,15),span('plic.c',20,30,26,29),span('memlayout.h',32,38,33,38),span('start.c',28,35,33)],
    'plicinit() và plicinithart() cấu hình trước khi gõ. Pending là trạng thái phần cứng minh họa cho một yêu cầu duy nhất.')
  if(step===4&&!handling)return item('CPU vào Trap','CPU ngừng luồng lệnh đang chạy, lưu địa chỉ trở về vào <code>sepc</code>, ghi nguyên nhân vào <code>scause</code> rồi nhảy tới địa chỉ trong <code>stvec</code>. Đây là phần việc của phần cứng. Từ lệnh kế tiếp, CPU chạy mã của kernel.','CPU Registers',
    [['scause','0x8000000000000009'],['Interrupt Type','Supervisor External'],['stvec','kernelvec'],['Pending[10]','1']],
    [span('trap.c',25,30,29),span('kernelvec.S',10,38,12),span('trap.c',45,52,47,52),span('trampoline.S',81,98,97,98)],
    'Minh họa CPU đang chạy kernel nên stvec trỏ tới kernelvec. Nếu đang ở U-mode thì stvec trỏ tới uservec.')
  if(step===4)return item('Trap Handler tìm nguồn ngắt','<code>kernelvec</code> lưu thanh ghi rồi gọi <code>kerneltrap()</code>. Hàm này gọi <code>devintr()</code>. Thấy <code>scause</code> là ngắt ngoài, <code>devintr()</code> hỏi PLIC bằng <code>plic_claim()</code>. Kết quả là <code>IRQ 10</code>, nên kernel gọi <code>uartintr()</code>.','trap.c · devintr()',
    [['scause','0x8000000000000009'],['plic_claim()','10 · UART0_IRQ'],['Pending[10]','0'],['Gọi tiếp','uartintr()']],
    [span('trap.c',194,219,199,206),span('trap.c',143,161,156),span('kernelvec.S',31,42,38),span('plic.c',32,39,37),span('trap.c',38,70,69)],
    'Nếu ngắt đến khi CPU ở U-mode thì uservec và usertrap() gọi devintr(). Ổ đĩa và đồng hồ cũng đi qua hàm này.')
  if(step===5)return item('UART Driver đọc byte','<code>uartintr()</code> đọc ISR rồi gọi <code>uartgetc()</code>. Thấy RX_READY, driver đọc RHR và gọi <code>consoleintr('+value+')</code>. FIFO trong ví dụ đã hết byte.','Trạng thái sau khi đọc',
    [['Biến c',repr+' · '+value],['LSR[0] · RX_READY','0'],['RHR','Không còn byte'],['IRQ 10','Đang xử lý']],
    [span('uart.c',138,155,149,153),span('uart.c',122,133,128,129),con(278,296,285,290)],
    'Đọc ISR và đọc dữ liệu là hai thao tác khác nhau. Vòng lặp có thể lấy nhiều byte trong một lần ngắt.')
  const lines={word:[336,345],line:[330,335],erase:[346,352],data:[353,369],eof:[353,369]}[kind]
  const edit=raw?con(317,327,317,324):con(lines[0],lines[1],...(!add?lines:[355,359]))
  if(step===6&&frame.sent){
    const eraseText=erase?'Xóa '+erase+' ký tự':''
    const sequence=erase?'08 20 08 × '+erase:hex(c)
    const refs=[span('uart.c',102,120,113,116),con(25,36,...(erase?[28,32]:[34,34])),edit,span('Makefile',176,186,180)]
    if(!frame.shown)return item('UART phát dữ liệu', '<code>consputc()</code> gọi <code>uartputc_sync()</code>. Driver chờ bit 5 của LSR bằng 1 rồi ghi vào THR để UART phát byte.'+
      (erase?' Mỗi lần xóa cần ba byte để lùi con trỏ, ghi dấu cách rồi lùi lại.':byte===13?' Enter đến dưới dạng CR, TTY gửi lại LF.':' Đây là chiều phát của cùng UART đã nhận phím.'),
      'UART TX · ghi qua MMIO',[['THR · địa chỉ','0x10000000'],['LSR[5] trước khi ghi','1'],['Chuỗi ghi (hex)',sequence],['Số byte phát',frame.tx.length]],
      refs,'Một lần gọi uartputc_sync() ghi một byte. Sơ đồ gộp các lần ghi của cùng một thao tác.')
    return item('Terminal nhận echo', 'QEMU chuyển dữ liệu từ cổng nối tiếp ảo tới Terminal trên máy chủ. '+
      (erase?'Terminal xóa phần vừa sửa.':c===10?'Terminal xuống dòng.':c===4?'Byte 0x04 là ký tự điều khiển nên Terminal không in gì và con trỏ không xuống dòng.':'Bạn đã thấy ký tự trên màn hình.')+
      ' Lúc này <code>read()</code> vẫn chờ dữ liệu được chốt.',
      'Màn hình · tty0',[['Nguồn','Kernel · ECHO'],['UART TX',sequence],['Hiển thị',eraseText||(c===10?'Xuống dòng':c===4?'Không hiện gì':byteText(c))],['read()','SLEEPING']],
      [refs[3],refs[1],refs[0],edit],'QEMU chạy với -nographic. Mô hình tách thời điểm phát và hiển thị để dễ quan sát. Kernel không chờ Terminal vẽ xong.')
  }
  if(step===6){
    const action=raw?'ICANON, ECHO và ISIG đều tắt. TTY giữ nguyên byte <code>'+value+'</code>. ttydemo nhận từng byte và tự in mã phím.':!add?'Lùi chỉ số <code>e</code> để xóa '+erase+' byte chưa chốt. Không được lùi qua <code>w</code>.':kind==='eof'?'Ctrl+D sẽ chốt dữ liệu hiện có và đánh dấu EOF.':(byte===13?'Đổi CR thành LF (<code>\\n</code>) để kết thúc dòng.':'Giữ ký tự <code>'+esc(repr)+'</code> cho dòng đang soạn.')+(m.echo?' TTY chuẩn bị gửi echo qua UART.':' ECHO tắt nên màn hình không hiện ký tự.')
    return item('TTY Layer xử lý ký tự','<code>consoleintr()</code> áp dụng quy tắc nhập (line discipline) cho tty0. '+action,'Cờ của struct tty',
      [['lflag',hex(m.flags)],['ICANON · sửa dòng',raw?'0':'1'],['ECHO · hiện ký tự',m.echo?'1':'0'],['ISIG · tạo tín hiệu',raw?'0':'1']],
      [edit,con(284,315,289,290),span('termios.h',7,17,14,16),con(217,227,221,225),con(25,36,28,34),span('uart.c',102,120,114,116)],
      'Line Discipline nằm trong console.c. consputc() gửi echo qua uartputc_sync(). Màn hình có thể hiện ký tự trước khi read() trả về.')
  }
  if(step===7){
    const reason=raw?'Raw chốt ngay từng byte.':full?'Input Buffer đủ 128 byte nên TTY chốt dữ liệu.':kind==='eof'?'Ctrl+D chốt phần đang soạn.':'Xuống dòng nên TTY chốt cả dòng.'
    const resume=frame.tx.length?'Sau khi ghi THR, <code>uartputc_sync()</code> trả quyền điều khiển về <code>consputc()</code>. '+(add?'':'Qua <code>echoerase()</code>, ')+'CPU tiếp tục chạy <code>consoleintr()</code> trong TTY Layer. ':''
    const text1=add?'Ghi <code>'+hex(c)+'</code> vào <code>buf['+prior.e%128+']</code>. ':'Xóa '+erase+' byte bằng cách lùi <code>e</code>. '
    const text2=commit?reason+' <code>consoleintr()</code> đặt <code>w = e</code> rồi gọi <code>wakeup(&amp;t-&gt;r)</code>. Tiến trình đang ngủ trong <code>consoleread()</code> chuyển sang <code>RUNNABLE</code> và chờ CPU.':'Chưa chốt dòng nên <code>w</code> giữ nguyên. Tiến trình vẫn ngủ trong <code>consoleread()</code> (SLEEPING).'
    return item(commit?'Chốt dữ liệu trong Input Buffer':'Cập nhật Input Buffer',resume+text1+text2+' Sau khi xử lý hết FIFO, kernel hoàn tất IRQ 10.','Input Buffer trong RAM',
      [['r · vị trí đọc',s.r],['w · cuối phần đã chốt',s.w],['e · cuối phần đang sửa',s.e],['Đọc được',(s.w-s.r)+' byte']],
      [raw?con(317,327,321,323):add?con(353,370,362,368):edit,con(38,63,43,46),span('proc.c',645,666,659,660),span('trap.c',202,219,216,217),span('plic.c',41,47,46)],
      'Chỉ số logic tăng theo byte, vị trí vật lý lấy modulo 128. plic_complete(10) ghi ID về PLIC sau khi uartintr() trở lại.')
  }
  const out=results.map(a=>a.length).join(' rồi ')
  const res=results.length&&results[0].length?short(display(results[0])):'—'
  const text=!commit?'Chưa có dòng nào được chốt. Vì <code>r == w</code>, tiến trình đang ngủ trong <code>consoleread()</code> (SLEEPING). Chọn <b>Enter</b> và chạy tiếp để xem lúc ứng dụng nhận dòng.':kind==='eof'&&!m.echo?'No-Echo đọc một lần. Ctrl+D đánh dấu cuối dữ liệu và không được chép vào User Buffer.':kind==='eof'?(results.length>1?'Lần đọc đầu nhận dữ liệu trước Ctrl+D. Lần kế tiếp gặp lại Ctrl+D và trả về 0 byte (EOF).':'Ctrl+D đứng đầu phần được đọc. Kernel trả về 0 byte (EOF) và không chép Ctrl+D vào User Buffer.'):'Khi được lên lịch, tiến trình tiếp tục <code>consoleread()</code>. Kernel chép '+out+' byte sang bộ nhớ người dùng qua <code>either_copyout()</code> rồi trả số byte qua <code>a0</code>.'
  return item(commit?'read() trả về':'read() · SLEEPING',text,'Lời gọi hệ thống',
    [['Đã gọi từ trước','read(0, buf, '+m.count+')'],['Trạng thái',commit?'Đã trả về':'SLEEPING'],['Dữ liệu',res],['Kết quả',commit?out+' byte':'Chưa trả về']],
    [commit?con(169,197,...(kind==='eof'?[171,177]:[180,186])):con(147,167,162,165),con(132,145,133,140),span('user/usys.pl',14,28,19,21),span('trap.c',50,69,54,68),span('syscall.h',2,9,6),span('syscall.c',148,163,154,158),span('sysfile.c',68,80,79),span('file.c',117,131,127,130),con(386,393,390),span('trampoline.S',143,154,153)],
    'Ứng dụng đã gọi read() qua ecall từ trước. IRQ của UART không gọi read() thay ứng dụng. Chọn File ở trên để lần theo syscall.')
}

export const outputNames=['ttydemo','write()','consolewrite()','uartwrite()','UART TX','Terminal']
export function outputLesson(frame,step,values){
  const {m,program,results}=frame
  const {text,chunks,ended}=program
  const count=text.length+' byte',first=text?hex(text.charCodeAt(0)):'—'
  const mode=!m.canon?'raw':m.echo?'cooked':'noecho'
  const demo=(...args)=>span('user/ttydemo.c',...args)
  const source=mode==='raw'?demo(53,66,59,65):mode==='cooked'?demo(25,38,32,36):demo(41,50,47,49)
  const print=(...args)=>span('user/printf.c',...args)
  const uart=span('uart.c',76,96,85,92)
  const item=(title,body,label,facts,refs,note)=>({values,title,body,label,facts,refs,note})
  const n=results.map(a=>a.length).join(' rồi ')
  if(step===9){
    const reason=!text?(results[0].length?'Gặp lệnh thoát q.':'read() trả về 0 byte (EOF).')+' ttydemo thoát vòng lặp và khôi phục chế độ TTY. Không có dòng kết quả để in.':
      mode==='cooked'?'Chương trình thêm ký tự kết thúc chuỗi rồi gọi <code>printf()</code> để in số byte và nội dung vừa đọc. Dấu xuống dòng cũng được tính.':
      mode==='raw'?'Kernel đã giao một byte. <code>ttydemo</code> tự in ký tự và mã thập phân dù ECHO tắt.':'<code>ttydemo</code> chỉ in số ký tự. Mã tính n − 1 khi n > 0 vì giả định byte cuối là xuống dòng.'
    return item('Ứng dụng nhận dữ liệu',reason,'User space · ttydemo '+mode,
      [['read() trả về',n+' byte'],['Xử lý',text?'printf()':'Thoát'],['Độ dài đầu ra',count],['Sau lượt này',ended?'Kết thúc':'Đọc tiếp']],
      [source,print(146,154,152),demo(81,92,90,91)],'Mô phỏng phần phản hồi của ttydemo. Các dòng hướng dẫn lúc khởi động được lược bỏ.')
  }
  if(step===10)return item('Gọi write()','<code>printf()</code> gom dữ liệu vào <code>obuf[128]</code>. Khi xả đệm, <code>write(1, obuf, olen)</code> dùng ecall để vào kernel. fd 1 là đầu ra chuẩn đang nối với tty0.',
    'System call · lần ghi đầu',[['a7 · SYS_write','16'],['a0 · stdout','1'],['a1 · địa chỉ','obuf'],['a2 · số byte',chunks[0].length]],
    [print(9,29,16,20),print(130,154,134),span('user/usys.pl',14,30,29),span('syscall.h',12,20,17),span('sysfile.c',82,95,89,94)],
    'Có '+chunks.length+' lần write() trong phản hồi này. Ứng dụng có Buffer riêng, khác với Input Buffer của TTY.')
  if(step===11)return item('TTY xử lý đầu ra','<code>sys_write()</code> gọi <code>filewrite()</code>. Vì fd 1 trỏ tới thiết bị console, kernel tra <code>devsw</code> và gọi <code>consolewrite()</code>. tty0 đang hiển thị nên kernel chuyển dữ liệu cho UART.',
    'Kernel · console.c',[['Thiết bị','tty0'],['Hàm ghi','consolewrite()'],['Mỗi đợt','Tối đa 32 byte'],['Tổng đầu ra',count]],
    [con(70,106,93,103),span('file.c',143,159,155,158),con(386,393,391),span('sysfile.c',82,95,94)],
    'Nếu ghi vào terminal đang ẩn, kernel giữ dữ liệu trong obuf của terminal đó.')
  if(step===12)return item('Driver gửi từng byte','<code>uartwrite()</code> giữ khóa TX và kiểm tra LSR[5]. Khi THR sẵn sàng, driver ghi một byte. Nếu UART bận, tiến trình có thể ngủ chờ ngắt TX.',
    'Kernel · uart.c',[['Khóa','tx_lock'],['Kênh chờ','tx_chan'],['Byte đầu',first],['Số lần ghi THR',text.length]],
    [uart,span('uart.c',138,155,143,145),span('uart.c',102,120,113,116)],
    'Đầu ra ứng dụng đi qua uartwrite(). Echo trong ngắt dùng uartputc_sync() và chờ bằng vòng lặp.')
  if(step===13)return item('UART phát đầu ra','Mỗi lần driver ghi THR, UART nhận thêm một byte để truyền. Cả echo và dữ liệu của ứng dụng đều đi qua cùng UART. Mô phỏng gộp các lần phát thành một đợt.',
    'UART TX · ứng dụng',[['THR đầu tiên',first],['THR cuối cùng',hex(text.charCodeAt(text.length-1))],['Số byte',text.length],['Nguồn','write()']],
    [uart,span('uart.c',22,39,26),con(93,106,103)],'THR là cổng ghi từng byte. Toàn bộ chuỗi không nằm đồng thời trong thanh ghi này.')
  return item('Terminal hiện kết quả','QEMU chuyển các byte ra Terminal. Phần màu xanh lá do ứng dụng in. '+(m.echo?'Phần màu tím là echo của TTY khi bạn gõ.':'Dù ECHO tắt, ứng dụng vẫn có thể ghi ra màn hình.'),
    'Màn hình · tty0',[['Ứng dụng','ttydemo '+mode],['Đã in',count],['ECHO',m.echo?'Bật':'Tắt'],['Tiếp theo',ended?'Kết thúc':'Chờ phím mới']],
    [source,span('Makefile',176,186,180),uart],'Màu chữ phân biệt nguồn dữ liệu trong mô hình. Terminal thực nhận một luồng byte chung.')
}
