import {guides,tasks} from './course-data.js'
import {blocks} from './blocks-data.js'
import {base} from './learn.js'
import {revision} from './sources.js'
export const lessons=[
 {
  "title": "Bức tranh chung",
  "sub": "Hardware Interrupt và System Call",
  "body": "Đọc các thanh ghi `RHR`, `LSR`, `PLIC_SCLAIM` và `scause`. Lần theo một byte từ UART đến `consoleintr()`. Xác định lúc PLIC báo ngắt, lúc `uartintr()` lấy byte và lúc `consoleread()` chép dữ liệu cho bên gọi.",
  "q": "Kể lại đường đi của phím `a` đến `read()` của shell. Khi nào xảy ra External Interrupt? Khi nào ứng dụng gọi System Call?",
  "check": "Vẽ lại hai đường thực thi. Đánh dấu nơi UART giữ byte, nơi PLIC cung cấp ID và nơi tiến trình đang chờ dữ liệu.",
  "read": "2, 3 và 3.2",
  "test": "Câu 2, 3",
  "loc": "kien-truc/drivers",
  "more": "user-space/edit",
  "step": 1
 },
 {
  "title": "struct tty và Input Buffer",
  "sub": "Các chỉ số r, w, e",
  "body": "Phân biệt `buf`, `r`, `w`, `e`, `lflag` và `fgpgid`. Với Cooked, phần `[r, w)` đã chốt và phần `[w, e)` còn sửa được. Tại dấu nhắc, shell dùng Raw và tự sửa dòng trong `readline()`.",
  "q": "Trong `ttydemo cooked`, gõ `ls` khi Input Buffer đang trống và chưa nhấn Enter. `r`, `w`, `e` bằng bao nhiêu? Tại sao kết quả khác khi gõ tại dấu nhắc shell?",
  "check": "Lập bảng `r`, `w`, `e` từ trạng thái rỗng sau từng thao tác `ls`, Ctrl+U, `cat`, Enter và `read()`. Đối chiếu với mã và thử `ttydemo cooked`.",
  "read": "5.1",
  "test": "Câu 20",
  "loc": "tty/input",
  "more": "tty/struct",
  "step": 7
 },
 {
  "title": "consoleintr() và xử lý phím",
  "sub": "Line Discipline trong Interrupt Handler",
  "body": "Theo thứ tự xử lý Ctrl+T và Ctrl+P, sau đó đến `ISIG`, rồi mới đến Raw hoặc Cooked. Tìm ba điều kiện chốt dòng ở Cooked.",
  "q": "Vì sao Interrupt Handler không được ngủ? Ctrl+C đi đâu nếu `TTY_RAW = 0`? Nếu chỉ tắt `ICANON` và giữ `ISIG` thì sao?",
  "check": "Dự đoán rồi thử Backspace, Ctrl+U và Ctrl+W trong `ttydemo cooked`. Trong `ttydemo raw`, thử Ctrl+C để xem byte 3 rồi gõ `q` để thoát.",
  "read": "5.2 và 2.4",
  "test": "Câu 6, 23, 25",
  "loc": "tty/discipline",
  "more": "tty/flags",
  "step": 6
 },
 {
  "title": "consoleread() và quyền đọc",
  "sub": "Chờ dữ liệu và SIGTTIN",
  "body": "Tách kiểm tra quyền đọc khỏi kiểm tra dữ liệu. Lần theo `SIGTTIN`, `stopcheck()`, `sleep_prepare()` và `sleep()`. Xét Ctrl+D khi chưa đọc và khi đã đọc một phần.",
  "q": "Sau khi chạy `cat &`, vì sao `jobs` báo “Stopped (tty input)”? Điều gì thay đổi khi chạy `fg`?",
  "check": "Chạy `cat &`, `jobs`, `fg`, gõ một dòng và nhấn Enter. Nhấn Ctrl+D ở đầu dòng mới để thoát.",
  "read": "5.3 và 4.3",
  "test": "Câu 4, 21, 22",
  "loc": "tty/reader",
  "more": "tty/fg",
  "step": 8
 },
 {
  "title": "Ghi ra màn hình",
  "sub": "Ghi từ tiến trình và echo",
  "body": "Đối chiếu đường `consolewrite()` gọi `uartwrite()` với đường `consputc()` gọi `uartputc_sync()`. Tìm nhánh ghi vào `obuf` khi terminal bị ẩn.",
  "q": "Vì sao `consolewrite()` có thể ngủ còn đường echo trong ngắt phải chờ bận?",
  "check": "So sánh lệnh `echo abc` với phản hồi khi gõ `a` trong Cooked. Xác định ngữ cảnh, khóa đang giữ và chỗ được phép ngủ.",
  "read": "5.2, 2.5 và 5.6",
  "test": "Câu 31",
  "loc": "tty/writer",
  "more": "tty/echo",
  "step": 0
 },
 {
  "title": "ioctl và các chế độ TTY",
  "sub": "TCSETS và TIOCSPGRP",
  "body": "Theo `tcsetattr()` qua `ioctl()`, `sys_ioctl()`, `fileioctl()` và `devsw[CONSOLE]` đến `consoleioctl()`. So sánh `TCSETS` khi tắt `ICANON` và `TIOCSPGRP`.",
  "q": "Khi chạy `ttydemo raw` rồi gõ `a`, đoạn mã nào giúp chương trình hiện ngay `key 'a' = 97`?",
  "check": "Dự đoán rồi thử `ttydemo cooked`, `ttydemo noecho` và `ttydemo raw`. Giải thích từng khác biệt bằng `ECHO`, `ICANON` và `ISIG`.",
  "read": "5.4 và 1.2",
  "test": "Câu 1, 17, 24",
  "loc": "tty/ioctl",
  "more": "user-space/ulib",
  "step": 6
 },
 {
  "title": "Hai terminal ảo",
  "sub": "Một UART, hai shell",
  "body": "Tìm nơi `init` tạo thiết bị, mở các fd và khởi chạy hai shell. Phân biệt `minor` với `cons.active`. Đọc `switchtty()` để thấy vai trò riêng của `obuf` và `line`.",
  "q": "Vì sao một UART phục vụ được hai terminal? Khi nào một phần đầu ra bị mất?",
  "check": "Nhấn Ctrl+T sang tty1, chạy `counter`, về tty0 rồi chờ một lúc. Chuyển lại tty1 để kiểm tra phần được giữ trong `obuf` (tối đa 2.048 byte cuối). Nhấn Ctrl+C ở tty1 để dừng.",
  "read": "5.6 và 5.1",
  "test": "Câu 28, 29, 30 · Sửa mã ở câu 39, 43",
  "loc": "tty/switch",
  "more": "user-space/sh1",
  "step": 0
 },
 {
  "title": "TTY, Signals và Shell",
  "sub": "Phối hợp xử lý job",
  "body": "Nối `ksignal()`, `sigdeliver()` và `stopcheck()` với `waitpid()`, `tcsetpgrp()` và việc lưu chế độ terminal của job. Kiểm tra tình huống tín hiệu đến giữa `sleep_prepare()` và `sleep()`.",
  "q": "Ctrl+Z khi chạy `counter` đi qua các hàm nào trong TTY, quản lý tiến trình và shell?",
  "check": "Thử `counter`, Ctrl+Z, `jobs`, `bg`, `fg`, Ctrl+C trong QEMU. Sau mỗi lệnh, chỉ ra nhóm giữ terminal và trạng thái của job.",
  "read": "4.2–4.3, 5.5, 6 và 7.1",
  "test": "Câu 7, 13, 26, 34 · Sửa mã ở câu 44",
  "loc": "user-space/jobs",
  "more": "tty/signals",
  "step": 0
 }
]
export const docs='https://github.com/kudohieu1209/20261/blob/b529af1ba2087596871cb0e952c42fc51bfdd926/HDH/src/subproject/docs/'
export const roadmapSource=docs+'hoc-tty/lo-trinh-tty.md'
export const theory=docs+'theory/project_theory.pdf'
export const questions=docs+'theory/cau_hoi_phan_bien.pdf'
const root=typeof location==='undefined'?'https://xv6-study.github.io/':
 location.protocol==='file:'?'./'+location.pathname.split('/').pop():location.origin+location.pathname
export function markdown(done=[],checks){
 const restricted='GitHub riêng · cần quyền truy cập'

 const sections=lessons.map(({title,body,q,read,test,check,loc,more},i)=>{
  const id=loc.split('/')[1], other=more.split('/')[1]
  const g=guides[i]
  const codeLinks=g.code.map(([unit,index,name])=>{
   const [p,a,b]=blocks[unit].refs[index]
   return '- ['+name+' · '+p+' (L'+a+'–'+b+')]('+base+p+'#L'+a+'-L'+b+')'
  })
  return [
   '## '+i+'. '+title,'',body,'',
   g.concept,'',
   '[Học bước '+i+']('+root+'#lo-trinh/'+i+') · ['+blocks[id].title+']('+root+'#so-do/'+loc+') · ['+blocks[other].title+']('+root+'#so-do/'+more+')',
   ...codeLinks,...g.samples.map(([label],k)=>'- [Mô phỏng '+label+']('+root+'#mo-phong/bai/'+i+'/'+k+')'),
   '- **Câu chốt** — '+q,
   '- **Kiểm chứng** — '+check,
   '- **Gợi ý** — '+g.answer,
   '- **Hỏi thêm** — '+g.follow+' '+g.hint,
   '- '+restricted+' · [Lý thuyết mục '+read+']('+theory+') · ['+test+']('+questions+')','',
   ...(checks?tasks.map((task,k)=>'- ['+(checks[i][k]?'x':' ')+'] '+task):
    ['- ['+(done[i]?'x':' ')+'] Mình đã giải thích được cơ chế và kiểm chứng dự đoán.'])].join('\n')
 })
 return ['# Lộ trình học đồ án TTY và Job Control','Hệ điều hành HUST · ET4291 · xv6-riscv · '+done.filter(Boolean).length+'/8 bước hoàn thành',
 'Bước 0 đặt nền tảng. Các bước 1–6 tập trung vào phần TTY. Bước 7 nối TTY với tiến trình, tín hiệu và shell.',
 'Registers ở bước 0 · [Thử RHR, LSR, PLIC_SCLAIM và scause]('+root+'#thanh-ghi/2).',
 'Với từng bước, hãy đọc lý thuyết và mã nguồn, tự trả lời câu chốt, dự đoán rồi kiểm chứng. Tự ghi chú vào bản console.c của mình. Dòng này làm gì? Vì sao cần nó? Nếu bỏ đi, điều gì sẽ xảy ra?',
 'Các lệnh thử chạy trong xv6 sau khi khởi động bằng make qemu. TTY Lab minh họa đường đi của byte. Các thử nghiệm job, tín hiệu và đổi terminal cần chạy trong QEMU.',
 ...sections,'## Ôn bảo vệ','Tự trình bày cả ba tình huống mà không nhìn mã. Giải thích vì sao Raw vẫn dùng Input Buffer, vì sao cat chạy nền bị dừng và vì sao một UART phục vụ được hai terminal.',
 '## Nguồn đối chiếu','[Lộ trình gốc · GitHub riêng]('+roadmapSource+') · [console.c]('+base+'kernel/tty/console.c) · [termios.h]('+base+'kernel/tty/termios.h) · [sh.c]('+base+'user/sh.c#L455-L530) · [Hướng dẫn demo]('+base+'README.md)',
 'Bản học này dùng mã hedieuhanh-hust tại commit '+revision.slice(0,7)+'. Bài gõ ls ở bước 1 được đặt rõ trong Cooked để phân biệt với dấu nhắc Raw của shell.'].join('\n\n')+'\n'
}
