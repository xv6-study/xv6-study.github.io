// Teaching categories. These are responsibilities, not the order of execution.
export const branches=[
 ['dataManagement','sky','flow',['ttyIO','lineRules']],
 ['terminalManagement','green','terminal',['ttyConfig','multiTTY']],
 ['coordination','gold','process',['ttyJobs','ttySync']]
]

// The first three fields supply the inspector. The last one labels the node.
export const functions={
 ttyPurpose:{
  vi:['TTY Layer','TTY quản lý dữ liệu, cấu hình terminal và việc phối hợp với tiến trình. Trong đồ án này, console.c cài đặt phần lớn các chức năng đó.','Ba nhánh gom các trách nhiệm của TTY để dễ học. Một hàm có thể làm nhiều việc. Ví dụ, consoleintr() vừa sửa dòng, vừa chốt dữ liệu và đánh thức bên đọc.'],
  en:['TTY Layer','The TTY layer manages data, terminal settings and access by processes. In this project, console.c implements most of these responsibilities.','The three branches group TTY responsibilities for study. A function can serve several of them. For example, consoleintr() edits a line, commits input and wakes readers.'],
  refs:'console.c:377-393 console.c:38-63 console.c:284-296 console.c:353-374',peer:'struct'
 },
 dataManagement:{
  vi:['Quản lý dữ liệu','TTY nhận byte từ driver UART, xử lý ký tự và cung cấp dữ liệu đã chốt cho tiến trình đọc. Theo chiều ra, ứng dụng ghi dữ liệu qua consolewrite().','Trong Cooked, gõ a có thể làm a xuất hiện ngay nhờ echo, dù read() vẫn chờ bạn kết thúc dòng.','Nhận, xử lý và xuất byte'],
  en:['Data Management','The TTY accepts bytes from the UART driver, processes characters and makes committed input available to readers. Applications send output through consolewrite().','In Cooked mode, echo can display a as soon as you type it while read() still waits for the end of the line.','Receive, process and send bytes'],
  refs:'console.c:353-371 console.c:169-196 console.c:87-106 uart.c:148-154',peer:'devsw'
 },
 ttyIO:{
  vi:['Quản lý đầu vào và đầu ra','Đầu vào: consoleintr() nhận byte từ UART; consoleread() chép dữ liệu đã chốt từ buf[] cho bên đọc. Đầu ra: consolewrite() gửi dữ liệu của terminal đang hiển thị qua uartwrite(), hoặc giữ trong obuf[] nếu terminal đang ẩn.','Ví dụ, trong Cooked, gõ a chưa làm read() trả dữ liệu. Ở chiều ngược lại, ứng dụng trên tty1 vẫn có thể ghi khi bạn ở tty0; phần đã giữ được xuất khi bạn chuyển về tty1.','Nhận, lưu và xuất byte'],
  en:['Input and Output Management','Input: consoleintr() receives bytes from UART; consoleread() copies committed input from buf[] to the reader. Output: consolewrite() sends output for the visible terminal through uartwrite(), or queues it in obuf[] for a hidden terminal.','In Cooked mode, typing a alone does not make read() return. In the other direction, an application on tty1 can write while you use tty0; the saved output is flushed when you switch back.','Receive, buffer and send bytes'],
  code:'consoleread() · consolewrite()',
  refs:'console.c:169-196 console.c:87-106 console.c:353-371 console.c:38-46 console.c:254-276 uart.c:148-154 uart.c:80-96',
  peers:[['input','Đầu vào trong console.c'],['writer','Đầu ra trong console.c']],step:7
 },
 lineRules:{
  vi:['Quy tắc nhập dòng','consoleintr() áp dụng quy tắc nhập theo lflag. ICANON cho phép sửa dòng, ECHO phản hồi ký tự. Ở chế độ dòng, xuống dòng, Ctrl+D hoặc đệm đầy sẽ chốt dữ liệu.','Trong Cooked, Backspace xóa ký tự chưa chốt. Trong Raw, ứng dụng nhận byte DEL và tự quyết định cách xử lý.','Sửa dòng, echo và chốt dữ liệu'],
  en:['Line Discipline','consoleintr() applies the rules selected by lflag. ICANON enables line editing and ECHO displays input. In canonical mode, a newline, Ctrl+D or a full buffer commits data.','In Cooked mode, Backspace erases an uncommitted character. In Raw mode, the application receives the DEL byte and decides what to do.','Edit, echo and commit input'],
  code:'consoleintr()',refs:'console.c:346-371 console.c:329-345 console.c:317-327 console.c:247-252 console.c:25-36',peer:'discipline',step:6
 },
 terminalManagement:{
  vi:['Quản lý terminal','Mỗi terminal có một struct tty riêng chứa cờ, nhóm tiền cảnh và các Buffer. cons.active chọn nơi nhận dữ liệu mới từ UART dùng chung.','Bạn có thể đặt tty0 ở Raw và tty1 ở Cooked. Chuyển terminal giữ nguyên cấu hình của từng bên.','Cấu hình và chuyển terminal'],
  en:['Terminal Management','Each terminal has its own struct tty with flags, a foreground process group and buffers. cons.active routes new input from the shared UART.','tty0 can use Raw while tty1 uses Cooked. Switching between them preserves the settings of each terminal.','Configure and switch terminals'],
  refs:'console.c:38-63 console.c:377-386 console.c:210-227 console.c:289-296',peer:'cons'
 },
 ttyConfig:{
  vi:['Cấu hình terminal','consoleioctl() đọc cờ qua TCGETS và cập nhật chúng qua TCSETS. termios.h định nghĩa ba tổ hợp Cooked, No-Echo và Raw từ ECHO, ICANON và ISIG.','Tắt ECHO chỉ ẩn ký tự. Khi tắt ICANON, kernel chốt cả phần đang soạn bằng w = e và đánh thức bên đọc.','Chọn chế độ nhập'],
  en:['Terminal Configuration','consoleioctl() reads flags with TCGETS and updates them with TCSETS. termios.h combines ECHO, ICANON and ISIG into Cooked, No-Echo and Raw presets.','Clearing ECHO hides typed characters. Clearing ICANON also commits pending input with w = e and wakes readers.','Set the input mode'],
  code:'consoleioctl()',refs:'console.c:210-227 termios.h:7-22 user/ulib.c:165-195',peer:'flags'
 },
 multiTTY:{
  vi:['Quản lý nhiều TTY','Ctrl+T gọi switchtty() để đổi cons.active giữa tty0 và tty1. Kernel phát đầu ra đã giữ hoặc vẽ lại dòng hiển thị rồi khôi phục phần nhập đang sửa nếu chế độ cho phép.','Đổi terminal sẽ chuyển nơi nhận phím tiếp theo. Các File Descriptor đã mở vẫn gắn với minor ban đầu.','Chuyển tty0 và tty1 bằng Ctrl+T'],
  en:['Multi-TTY Management','Ctrl+T calls switchtty() to change cons.active between tty0 and tty1. The kernel flushes pending output or redraws the current line and restores editable text when the mode allows.','Switching changes where the next keystroke goes. Open file descriptors keep their original minor numbers.','Switch tty0 and tty1 with Ctrl+T'],
  code:'switchtty()',refs:'console.c:254-276 console.c:289-296 console.c:59-63 user/init.c:15-49',peer:'switch'
 },
 coordination:{
  vi:['Phối hợp với tiến trình','TTY kiểm tra nhóm nào được đọc và phối hợp với proc.c khi tiến trình cần chờ, thức dậy hay nhận tín hiệu. cons.lock bảo vệ trạng thái dùng chung.','Hai câu hỏi độc lập khi đọc là nhóm này có quyền đọc không và đã có dữ liệu được chốt chưa.','Quyền đọc và đồng bộ'],
  en:['Process Coordination','The TTY checks which process group may read and works with proc.c to wait, wake readers and deliver signals. cons.lock protects shared state.','A read depends on two separate questions. Is this group allowed to read? Is committed input available?','Control access and waiting'],
  refs:'console.c:131-145 console.c:147-167 console.c:304-315 proc.c:645-666',peer:'fg'
 },
 ttyJobs:{
  vi:['Điều khiển job và tín hiệu','TTY lưu fgpgid để kiểm tra quyền đọc. Nhóm nền cố đọc thường nhận SIGTTIN. Khi ISIG bật, Ctrl+C và Ctrl+Z gửi SIGINT và SIGTSTP tới nhóm tiền cảnh nếu có.','Thử cat & trong xv6. TTY kiểm tra quyền đọc, proc.c xử lý tín hiệu, còn shell giữ bảng job và thực hiện fg, bg.','Kiểm tra nhóm và gửi tín hiệu'],
  en:['Job Control & Signal Handling','The TTY uses fgpgid to check read access. A background group trying to read normally receives SIGTTIN. With ISIG set, Ctrl+C and Ctrl+Z send SIGINT and SIGTSTP to the foreground group if one exists.','Try cat & in xv6. The TTY checks access, proc.c handles signals and the shell manages the job table and the fg and bg commands.','Check groups and send signals'],
  code:'fgpgid · ksignal()',refs:'console.c:132-145 console.c:304-315 console.c:229-243 proc.c:727-745 user/sh.c:290-320',peer:'signals'
 },
 ttySync:{
  vi:['Đồng bộ','cons.lock bảo vệ trạng thái khi driver và tiến trình cùng truy cập. Nếu chưa đọc được byte nào và r = w, bên đọc đăng ký chờ trên địa chỉ của r, thả khóa rồi ngủ.','Khi Enter chốt dòng, wakeup() chuyển bên đọc đang ngủ sang RUNNABLE. Tiến trình phải được lập lịch lại rồi mới lấy khóa và kiểm tra dữ liệu.','Chờ và đánh thức bên đọc'],
  en:['Synchronization','cons.lock protects state shared by interrupt handlers and processes. If no bytes have been read and r = w, the reader registers its wait on the address of r, releases the lock and sleeps.','When Enter commits a line, wakeup() makes a sleeping reader RUNNABLE. The scheduler must select it before it can reacquire the lock and recheck the data.','Wait and wake readers'],
  code:'sleep() · wakeup()',refs:'console.c:147-167 console.c:362-369 console.c:317-325 proc.c:645-666',peer:'wait',step:8
 }
}

