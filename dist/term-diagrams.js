import {enter,resizePanel} from './ui-motion.js'
import {blank, snapshot, byteText, display, bytes} from './model.js'
import {icon} from './icons.js'
import {esc} from './steps.js'

// The diagram examples are independent of the current simulation.
const block=(tone,title,detail,glyph='chip',extra='')=>
  `<div class="td-block td-${tone}"><strong>${icon(glyph,17)}${esc(title)}</strong>${extra}<span>${esc(detail)}</span></div>`
const hw=(title,detail,extra)=>block('hw',title,detail,'chip',extra)
const os=(title,detail,glyph='code')=>block('os',title,detail,glyph)
const user=(title,detail)=>block('user',title,detail,'terminal')
const wire=label=>`<div class="td-wire"><span>${esc(label)}</span><i aria-hidden="true"></i></div>`
const flow=(...parts)=>`<div class="td-flow">${parts.join('')}</div>`
const scene=(drawing,caption)=>`${drawing}<div class="td-note">${icon('detail',16)}<span>${esc(caption)}</span></div>`

function ring(stage,t){
  // Start close to the end of buf so Enter crosses the physical boundary.
  const empty={...blank(),r:126,w:126,e:126}
  const a=snapshot(empty,97,'cooked',8).s
  const ab=snapshot(a,98,'cooked',8).s
  const frame=snapshot(ab,13,'cooked',stage===2?8:7)
  const s=stage===0?ab:frame.s
  const cells=[125,126,127,128,129,130].map(i=>{
    const used=i>=s.r&&i<s.e
    const labels=['r','w','e'].filter(k=>s[k]===i).join(' ')
    const state=used?(i<s.w?'ready':'editing'):'empty'
    return `<div class="td-slot ${state}"><span>[${i%128}]</span><b>${used?esc(byteText(s.buf[i%128])):'·'}</b><strong>${labels}</strong></div>`
  }).join('')
  const badge=stage===0?t('Đang sửa','Editing'):stage===1?t('Đã chốt','Committed'):t('Đã đọc','Consumed')
  const strip=`<div class="td-ring"><div class="td-indices"><strong>${badge}</strong><span>r = ${s.r}</span><span>w = ${s.w}</span><span>e = ${s.e}</span></div>
    <div class="td-slots">${cells}</div></div>`
  return scene(strip,[
    t('Hai byte a và b nằm ở ô 126 và 127. Byte tiếp theo sẽ vào ô 128 % 128 = 0.',
      'Bytes a and b occupy slots 126 and 127. The next byte goes into slot 128 % 128 = 0.'),
    t('Enter ghi LF vào ô 0. w tiến đến e, cả ba byte đã sẵn sàng cho read().',
      'Enter stores LF in slot 0. Moving w to e makes all three bytes available to read().'),
    t('read() trả 3 byte “ab\\n”. r bắt kịp w. Các ô đã đọc có thể dùng lại.',
      'read() returns 3 bytes, “ab\\n”. Now r equals w and the consumed slots can be reused.')
  ][stage])
}

function modeExample(i,t){
  const mode=['cooked','noecho','raw'][i]
  const {m,results}=snapshot(blank(),97,mode,8)
  return scene(flow(
    os('TTY Flags',`ICANON ${+m.canon} · ECHO ${+m.echo} · ISIG ${(m.flags>>2)&1}`,'state'),
    wire('a'),
    os('Input Buffer',m.canon?'r = w = 0 · e = 1':'r = 0 · w = e = 1','memory'),
    wire(m.canon?t('Chờ','Wait'):'wakeup()'),
    user('read()',results.length?'1 byte · a':'SLEEPING')
  ),m.echo?t('Gõ a, Terminal hiện a ngay. read() vẫn chờ TTY chốt dòng.',
             'Typing a immediately echoes a. read() still waits for a committed line.'):
     m.canon?t('Gõ a, Terminal không hiện ký tự. Nhấn Enter để chốt dòng như Cooked.',
               'Typing a produces no echo. Press Enter to commit the line as in Cooked.'):
             t('Không có echo. TTY chốt ngay byte a. Sau khi đọc, r cũng tăng lên 1.',
               'No echo. The TTY commits a immediately. After the read, r also advances to 1.'))
}

function discipline(i,t){
  const a=snapshot(blank(),97,'cooked',8).s
  const b=[127,13,3,23][i]
  const key=['Backspace','Enter','Ctrl+C','Ctrl+W'][i]
  const signal=b===3
  const raw=i===3
  const frame=signal?null:snapshot(raw?blank():a,b,raw?'raw':'cooked',7)
  const result=signal?os('SIGINT','ksignal()','pulse'):
    os('Input Buffer',display(bytes(frame.s))||'∅','memory')
  return scene(flow(
    user(key,raw?'Raw · ∅':'Cooked · a'),
    wire('consoleintr()'),
    os(signal?'ISIG = 1':'ICANON = '+Number(!raw),
       signal?'e = w':raw?'0x17':b===13?'CR → LF':'e = e − 1','state'),
    wire(signal?'Ctrl+C':raw||frame.op.commit?'w = e':t('Xóa','Erase')),result
  ),[
    t('Backspace xóa a vì ký tự này chưa được chốt. e chỉ lùi đến w.',
      'Backspace removes the uncommitted a. The edit index e cannot move behind w.'),
    t('Enter thêm LF sau a, chốt dòng và đánh thức bên đọc.',
      'Enter appends LF after a, commits the line and wakes the reader.'),
    t('ISIG được xét trước ICANON. Ctrl+C bỏ dòng đang soạn và gửi SIGINT nếu đã có Foreground Process Group.',
      'ISIG is checked before ICANON. Ctrl+C discards the draft and sends SIGINT if a foreground group is set.'),
    t('Ở Raw, Ctrl+W là byte 0x17. Ctrl+T và Ctrl+P vẫn được xử lý riêng trước nhánh Raw.',
      'In Raw mode Ctrl+W is byte 0x17. Ctrl+T and Ctrl+P are still handled before the Raw branch.')
  ][i])
}

export function termDiagrams(lang){
  const t=(vi,en)=>lang==='en'?en:vi
  return {
    registers:{
      title:t('Register nằm ở đâu và giữ gì?', 'Where does each register live?'),
      options:['GPR','CSR','UART'],target:'kien-truc/cpu',
      draw:i=>[
        scene(flow(user('read()', 'fd = 0'),wire(t('Đối số','Argument')),hw('CPU · a0','0'),wire(t('Trả về','Return')),hw('CPU · a0','2')),
          t('Khi gọi read(), a0 chứa fd. Sau khi đọc hai byte, a0 chứa số byte đã đọc.',
            'At entry a0 holds the file descriptor. After a two-byte read, a0 holds the byte count.')),
        scene(flow(hw('CPU','Trap'),wire(t('Lưu','Save')),hw('CSR · scause','Interrupt · 9'),wire('csrr'),os('devintr()','r_scause()')),
          t('Khi nhận Supervisor External Interrupt, CPU lưu nguyên nhân vào scause. Kernel dùng lệnh csrr để đọc CSR này.',
            'On a supervisor external interrupt, the CPU records the cause in scause. The kernel reads this CSR with csrr.')),
        scene(flow(hw('UART','RX FIFO'),wire(t('Byte đầu','First byte')),hw('UART · RHR','0x61'),wire('load'),os('uartgetc()', 'c = 0x61')),
          t('RHR thuộc UART. Driver đọc RHR để lấy byte đầu của RX FIFO. Xem mục MMIO để hiểu cách CPU truy cập RHR.',
            'RHR belongs to the UART. Reading it retrieves the oldest byte in the RX FIFO. See MMIO for the address mapping.'))
      ][i]
    },
    mmio:{
      title:t('Cùng địa chỉ, hai hướng truyền','One address, two directions'),
      options:[t('Đọc','Read'),t('Ghi','Write')],target:'kien-truc/uart',
      draw:write=>{
        const address=hw('0x10000000','UART0 + 0 · DLAB = 0')
        return write?
          scene(flow(os('CPU','WriteReg(THR, c)'),wire('store'),address,wire('0x61'),hw('THR','TX FIFO')),
            t('Ghi 0x61 vào THR để UART phát ký tự a.','Writing 0x61 to THR sends the character a.')):
          scene(flow(hw('RHR','RX FIFO'),wire('0x61'),address,wire('load'),os('CPU','c = ReadReg(RHR)')),
            t('Lệnh đọc lấy byte đầu RX FIFO. CPU nhận 0x61, tức ký tự a.',
              'The load takes the oldest byte from the RX FIFO. The CPU receives 0x61, the character a.'))
      }
    },
    fifo:{
      title:t('UART nhận lần lượt a, b, c','UART receives a, b, c in order'),
      options:[t('Ban đầu','Initial'),t('Đọc 1 byte','Read one'),t('Đọc hết','Drain')],target:'tty/driver',
      draw:i=>{
        const n=[0,1,3][i]
        const queue='abc'.slice(n)
        const slots=`<div class="td-fifo">${[0,1,2].map(k=>`<b>${queue[k]||'·'}</b>`).join('')}</div>`
        return scene(flow(hw('RX FIFO','LSR[0] = '+Number(n<3),slots),wire('RHR'),
          os('uartgetc()',queue?'RHR → '+queue[0]:t('Trả về −1','Returns −1')),wire(t('Đã đọc','Read')),
          os('UART Driver','abc'.slice(0,n)||'∅','memory')),
          t('Ô trái là đầu hàng. Đọc RHR lấy byte cũ nhất và làm byte tiếp theo trở thành đầu hàng.',
            'The oldest byte is on the left. Reading RHR removes it and exposes the next byte.'))
      }
    },
    plic:{
      title:t('Vòng đời của IRQ 10','Life cycle of IRQ 10'),
      options:['Pending','Claim','Complete'],target:'kien-truc/plic',
      draw:i=>scene([
        flow(hw('UART0','IRQ 10'),wire(t('Yêu cầu','Request')),hw('PLIC','Pending[10] = 1'),wire('S external'),hw('Hart 0','Priority 1 > 0')),
        flow(os('Hart 0','plic_claim()','chip'),wire(t('Đọc','Read')),hw('PLIC_SCLAIM','Pending[10] = 0'),wire('ID 10'),os('devintr()','uartintr()')),
        flow(os('Hart 0','plic_complete(10)','chip'),wire(t('Ghi ID 10','Write ID 10')),hw('PLIC_SCLAIM','Pending[10] = 0'),wire('Complete'),hw('IRQ 10',t('Sẵn sàng nhận tiếp','Ready for next IRQ')))
      ][i],[
        t('IRQ 10 đã bật và có ưu tiên 1, cao hơn ngưỡng 0 của hart 0.',
          'IRQ 10 is enabled with priority 1 above the threshold of 0 on hart 0.'),
        t('Đọc PLIC_SCLAIM trả ID 10 và xóa bit pending. Driver vẫn phải đọc byte từ UART.',
          'Reading PLIC_SCLAIM returns ID 10 and clears pending. The driver still has to read the UART.'),
        t('Sau uartintr(), hart 0 ghi ID 10 về PLIC_SCLAIM để hoàn tất xử lý.',
          'After uartintr(), hart 0 writes ID 10 back to PLIC_SCLAIM to complete service.')
      ][i])
    },
    irq:{
      title:t('Hai đường đi của cùng một sự kiện','Two paths for one event'),
      options:['IRQ','Byte'],target:'ma-nguon/interrupt',
      draw:data=>data?
        scene(flow(hw('UART0','RX FIFO · a'),wire('RHR'),os('uartgetc()','c = 0x61'),wire('0x61'),os('consoleintr(c)','TTY Layer')),
          t('Byte a nằm trong UART cho đến khi UART Driver đọc RHR rồi chuyển byte cho TTY.',
            'Byte a stays in the UART until the driver reads RHR and passes the byte to the TTY.')):
        scene(flow(hw('UART0','RX_READY = 1'),wire('IRQ 10'),hw('PLIC','Pending[10] = 1'),wire('S external'),hw('CPU','scause · code 9')),
          t('PLIC báo Interrupt cho CPU. Mã 9 cho biết loại Interrupt, còn ID 10 cho biết nguồn là UART0.',
            'The PLIC signals an interrupt. Code 9 identifies the interrupt type and ID 10 identifies UART0.'))
    },
    trap:{
      title:t('CPU chọn điểm vào Trap','Selecting a trap entry point'),
      options:['User · ecall','Kernel · IRQ','User · IRQ'],target:'kien-truc/syscall',
      draw:i=>scene(flow(
        hw(i===1?'S-mode':'U-mode',i?'External Interrupt':'ecall · read()'),
        wire('stvec'),os(i===1?'kernelvec':'uservec',i?'scause · code 9':'scause = 8','chip'),
        wire(i===1?'kerneltrap()':'usertrap()'),os(i?'devintr()':'syscall()',i?'plic_claim()':'SYS_read = 5')
      ),i?t('Khi có IRQ, CPU lưu PC vào sepc. Vector phụ thuộc vào chế độ đang chạy khi bị ngắt.',
             'For an IRQ the CPU saves the PC in sepc. The vector depends on which mode was interrupted.'):
           t('Với ecall, usertrap() tăng PC đã lưu thêm 4 để quay về lệnh kế tiếp.',
             'For ecall, usertrap() advances the saved PC by 4 to resume at the next instruction.'))
    },
    tty:{
      title:t('Một UART, hai terminal','One UART, two terminals'),
      options:['tty0','tty1'],target:'tty/switch',
      draw:i=>scene(flow(hw('UART0','RHR · a'),wire('uartintr()'),
        os('consoleintr()','cons.active = '+i,'state'),wire('0x61'),
        `<div class="td-pair">${[0,1].map(n=>block(i===n?'user':'muted','tty'+n,
          i===n?'Input Buffer ← a':t('Giữ nguyên','Unchanged'),'terminal')).join('')}</div>`
      ),t('Ctrl+T đổi cons.active. Chỉ terminal đang hiển thị nhận ký tự a. Mỗi TTY giữ Input Buffer và cờ riêng.',
          'Ctrl+T switches cons.active. Only the visible terminal receives a. Each TTY has its own input buffer and flags.'))
    },
    discipline:{
      title:t('TTY xử lý từng phím thế nào?','How does the TTY handle this key?'),
      options:['Backspace','Enter','Ctrl+C','Ctrl+W · Raw'],target:'tty/discipline',draw:i=>discipline(i,t)
    },
    buffer:{
      title:t('Ring Buffer từ ô 127 về ô 0','Ring buffer at wraparound'),
      options:[t('Gõ ab','Type ab'),'Enter','read()'],target:'tty/input',draw:i=>ring(i,t)
    },
    modes:{
      title:t('Gõ a trong từng chế độ','Typing a in each mode'),
      options:['Cooked','No-Echo','Raw'],target:'tty/flags',draw:i=>modeExample(i,t)
    },
    read:{
      title:t('Đọc từ console qua fd 0','Reading the console on fd 0'),
      options:[t('Gọi read()','Call read()'),t('Trong kernel','In kernel'),t('Trả về','Return')],target:'tty/reader',
      draw:i=>[
        scene(flow(user('User Space','read(0, buf, 127)'),wire('usys.S'),user('a7 = 5','a0 = 0 · a1 = buf · a2 = 127'),wire('ecall'),os('usertrap()','scause = 8')),
          t('Ví dụ đọc dòng a và Enter ở Cooked. 127 là số byte tối đa ứng dụng yêu cầu.',
            'This example reads a and Enter in Cooked mode. The application requests up to 127 bytes.')),
        scene(flow(os('syscall()','SYS_read = 5'),wire('sys_read()'),os('fileread()','FD_DEVICE'),wire('devsw'),os('consoleread()','Input Buffer','memory')),
          t('fd 0 trỏ đến console. Nếu chưa có dữ liệu đã chốt, tiến trình đọc có thể ngủ tại đây.',
            'File descriptor 0 points to the console. The reader can sleep here until input is committed.')),
        scene(flow(os('Input Buffer','a · LF','memory'),wire('either_copyout()'),user('User Buffer','a · LF'),wire(t('Kết quả','Result')),user('read()','a0 = 2')),
          t('Kernel chép từng byte vào User Buffer. Khi về User Space, a0 chứa số byte đã đọc.',
            'The kernel copies each byte to the user buffer. On return to user space a0 holds the byte count.'))
      ][i]
    },
    sleep:{
      title:t('Khi nào tiến trình được chạy lại?','When does the reader run again?'),
      options:['SLEEPING','RUNNABLE','RUNNING'],target:'tty/wait',
      draw:i=>scene([
        flow(os('consoleread()','r = w'),wire('sleep_prepare()'),
          os('&t->r','Wait channel','clock'),wire('sleep()'),os('SLEEPING',t('Chờ dữ liệu','Waiting for input'),'process')),
        flow(os('consoleintr()','Enter → LF'),wire('w = e'),
          os('wakeup(&t->r)',t('Đã chốt dòng','Line committed'),'clock'),wire(t('Đánh thức','Wake')),
          os('RUNNABLE',t('Chờ CPU','Waiting for CPU'),'process')),
        flow(os('scheduler()','RUNNABLE','clock'),wire('swtch()'),
          os('RUNNING',t('Lấy lại khóa','Reacquire lock'),'process'),wire('cons.lock'),
          os('consoleread()',t('Kiểm tra r và w','Check r and w'),'memory'))
      ][i],[
        t('Bên đọc chưa nhận byte nào. Kernel đăng ký chờ trên &t->r, thả khóa rồi ngủ.',
          'No bytes have been read. The kernel registers the wait on &t->r, releases the lock and sleeps.'),
        t('Enter chốt dòng. wakeup() chuyển bên đọc sang RUNNABLE, vẫn phải đợi CPU.',
          'Enter commits the line. wakeup() makes the reader RUNNABLE. It still waits for CPU time.'),
        t('Khi scheduler chọn tiến trình, nó lấy lại khóa và kiểm tra r, w trước khi đọc.',
          'Once scheduled, the process reacquires the lock and rechecks r and w before reading.')
      ][i])
    },
    privilege:{
      title:t('CPU đổi chế độ khi nào?','When does the CPU change privilege?'),
      options:['M-mode','S-mode','U-mode'],target:'kien-truc/boot',
      draw:i=>[
        scene(flow(os('M-mode','start.c · Machine'),wire('mret'),
          os('S-mode','main() · Supervisor')),
          t('Chỉ lúc khởi động: start.c đặt chế độ đích là S-mode rồi chạy mret để vào main().',
            'At boot only, start.c selects S-mode and executes mret to enter main().')),
        scene(flow(user('U-mode','cat · read()'),wire('ecall'),os('S-mode','usertrap() · sys_read()')),
          t('Ứng dụng cần kernel đọc dữ liệu. ecall làm CPU chuyển từ U-mode sang S-mode.',
            'The application asks the kernel to read data. ecall transfers the CPU from U-mode to S-mode.')),
        scene(flow(os('S-mode','prepare_return()'),wire('sret'),user('U-mode','cat · read()')),
          t('Kernel chuẩn bị địa chỉ quay lại; sret trả CPU về U-mode để chương trình chạy tiếp.',
            'The kernel prepares the return address. sret resumes the application in U-mode.'))
      ][i]
    },
    fg:{
      title:t('Ai được đọc tty0?','Who may read tty0?'),
      options:['Foreground','Background','fgpgid = 0'],target:'tty/fg',
      draw:i=>scene(flow(user('Process','pgid = '+(i===1?24:12)),wire('read()'),
        os('tty0','fgpgid = '+(i===2?0:12),'state'),wire([t('Khớp','Match'),'24 ≠ 12',t('Chưa đặt','Unset')][i]),
        i===1?block('alert','SIGTTIN','PGID 24','pulse'):os('Input Buffer',t('Kiểm tra r và w','Check r and w'),'memory')
      ),[
        t('pgid khớp với fgpgid nên tiến trình được kiểm tra dữ liệu. Nó vẫn có thể chờ nếu r = w.',
          'The group matches so the reader may check for data. It can still wait if r = w.'),
        t('Nếu chưa đọc byte nào và không bỏ qua SIGTTIN, kernel gửi tín hiệu tới cả nhóm 24.',
          'With no bytes read and SIGTTIN not ignored, the kernel signals the entire group 24.'),
        t('Khi fgpgid bằng 0, xv6 bỏ qua bước so sánh nhóm và kiểm tra dữ liệu.',
          'When fgpgid is zero, xv6 skips the group comparison and checks for data.')
      ][i])
    }
  }
}

export function diagramFigure(id,diagram,stage=0){
  const {title,options,draw}=diagram
  return `<figure class="term-diagram" data-diagram="${id}" data-stage="${stage}">
    <figcaption>
      <span id="td-${id}">${icon('flow',18)}${esc(title)}</span>
      <div role="group" aria-labelledby="td-${id}">${options.map((label,i)=>
        `<button type="button" data-stage-index="${i}" aria-pressed="${i===stage}">${esc(label)}</button>`
      ).join('')}</div>
    </figcaption>
    <div class="td-scene" aria-live="polite" aria-atomic="true">${draw(stage)}</div>
  </figure>`
}

export function bindDiagrams(el,diagrams){
  for(const figure of el.querySelectorAll('[data-diagram]')){
    figure.onclick=event=>{
      const button=event.target.closest('[data-stage-index]')
      if(!button||figure.dataset.stage===button.dataset.stageIndex)return
      figure.dataset.stage=button.dataset.stageIndex
      for(const b of figure.querySelectorAll('button'))b.setAttribute('aria-pressed',b===button)
      const scene=figure.querySelector('.td-scene')
      resizePanel(scene,()=>{
       scene.innerHTML=diagrams[figure.dataset.diagram].draw(+figure.dataset.stage)
      })
      enter(scene)
    }
  }
}

// Two roadmap topics have no standalone glossary entry.
export function courseDiagrams(){
  return {...termDiagrams('vi'),
    output:{
      title:'Hai đường ghi qua UART TX',options:['Kernel Echo','Ứng dụng','TTY ẩn'],
      draw:i=>[
        scene(flow(os('consoleintr()','Interrupt Handler'),wire('echo'),os('consputc()','uartputc_sync()'),wire('THR'),hw('UART TX','a')),
          'Khi ECHO bật, kernel có thể gửi ký tự trước cả lúc read() trả về.'),
        scene(flow(user('ttydemo','write(1, …)'),wire('fd 1'),os('consolewrite()','uartwrite()'),wire('THR'),hw('UART TX','Terminal')),
          'Tiến trình có thể ngủ khi UART TX đang bận.'),
        scene(flow(os('consolewrite()','minor ≠ cons.active'),wire('ghi'),os('obuf','2.048 byte','memory'),wire('switchtty()'),hw('UART TX','Terminal')),
          'Kernel giữ phần đầu ra mới nhất cho đến khi terminal này được chọn.')
      ][i]
    },
    jobs:{
      title:'Dừng và tiếp tục counter',options:['Ctrl+Z','bg','fg'],
      draw:i=>[
        scene(flow(os('TTY','ISIG · Ctrl+Z'),wire('SIGTSTP'),os('counter','STOPPED','process'),wire('waitpid()'),user('Shell','Foreground')),
          'Shell nhận thông báo job đã dừng rồi lấy lại terminal.'),
        scene(flow(user('Shell','bg'),wire('SIGCONT'),os('counter','RUNNABLE','process'),wire('write()'),hw('Terminal','tty0')),
          'counter tiếp tục chạy ở nền và vẫn có thể ghi ra màn hình. Shell giữ quyền đọc.'),
        scene(flow(user('Shell','fg'),wire('tcsetpgrp()'),os('TTY','fgpgid = job.pgid'),wire('Ctrl+C'),os('counter','SIGINT','process')),
          'Shell giao terminal cho nhóm của job. Ctrl+C lúc này nhắm tới nhóm của counter.')
      ][i]
    }
  }
}
