// Each excerpt reuses the range of an existing block at the displayed revision.
export const guides=[
 {
  diagram:'irq',terms:['UART','PLIC','Hardware Interrupt','Trap','System Call'],
  concept:'Shell gọi `read()` để lấy phím. Nếu chưa có dữ liệu, tiến trình có thể ngủ. Hãy theo dõi riêng tín hiệu IRQ và byte a. Chúng đi qua những khối nào?',
  code:[
   ['interrupt',0,'Xác định nguồn ngắt','Trong devintr(), tìm lúc CPU đọc scause, nhận ID từ PLIC và gọi uartintr().'],
   ['interrupt',2,'Lấy byte từ UART','uartgetc() kiểm tra LSR rồi đọc RHR. Vòng lặp chuyển từng byte sang consoleintr().'],
   ['discipline',1,'Chốt byte trong Raw','ICANON tắt nên TTY chốt byte ngay và đánh thức tiến trình đang chờ.'],
   ['edit',0,'Đọc từng phím ở shell','readline() chuyển terminal sang Raw để shell tự xử lý từng ký tự.']
  ],
  samples:[['Raw · phím a','raw','',97,2]],
  observe:'Theo dõi IRQ 10 ở PLIC. Đến UART Driver, byte a mới rời RX FIFO. Đi tiếp đến read() và đối chiếu với shell trong phần Mã nguồn. Ứng dụng mô phỏng là ttydemo.',
  answer:'Shell gọi read() bằng System Call. Khi UART nhận a, External Interrupt có thể xảy ra dù tiến trình đọc đang ngủ. PLIC báo ngắt, CPU vào Trap, devintr() nhận IRQ 10 và gọi uartintr(). Driver đọc RHR rồi đưa byte cho consoleintr(). Trong Raw, TTY chốt ngay và gọi wakeup(). Khi được chạy lại, consoleread() chép byte sang User Space.',
  follow:'Nếu ngắt đến trước lời gọi read() thì sao?',
  hint:'Nếu TTY đã chốt byte và chưa có ai đọc, read() có thể lấy ngay dữ liệu đang nằm trong Input Buffer.'
 },
 {
  diagram:'buffer',terms:['Input Buffer','ICANON','Cooked','Raw'],
  concept:'Trong Cooked, [r, w) chứa byte đã chốt, [w, e) còn sửa được. Chỉ số tăng theo số byte. Chia lấy dư cho 128 để tìm ô vật lý. Thử Enter ở ô cuối rồi theo dõi read().',
  code:[
   ['input',0,'Ba chỉ số của Input Buffer','r chỉ byte tiếp theo để đọc, w là ranh giới đã chốt và e là vị trí ghi tiếp.'],
   ['discipline',2,'Xóa phần đang sửa','Ctrl+U lùi e đến w. Backspace chỉ xóa một byte khi e khác w.'],
   ['input',1,'Ghi và chốt dòng','Theo dõi phép tăng e và các điều kiện gán w = e.'],
   ['input',3,'Tiêu thụ dữ liệu','r tăng khi đọc. Để ý trường hợp Ctrl+D khiến r lùi lại.']
  ],
  samples:[['Cooked · ls','cooked','l',115,7],['Ctrl+U sau ls','cooked','ls',21,7],['cat + Enter','cooked','cat',13,7]],
  observe:'Cả ba ví dụ đều bắt đầu với r = w = e = 0. So sánh Input Buffer sau ls, sau Ctrl+U và sau Enter. Ở ví dụ cuối, chọn Bước tiếp để xem read().',
  answer:'Khi bắt đầu với ba chỉ số bằng 0, gõ ls cho (r, w, e) = (0, 0, 2). Ctrl+U đưa e về 0. Sau cat là (0, 0, 3), sau Enter là (0, 4, 4) vì LF cũng chiếm một byte. Đọc đủ dòng cho (4, 4, 4). Shell ở Raw nhận từng byte và tự soạn dòng.',
  follow:'Vì sao e = 128 vẫn có thể trỏ tới ô đầu tiên?',
  hint:'Ô vật lý là e % 128. Khi e = 128, kết quả bằng 0. Độ dài đang dùng là e − r.'
 },
 {
  diagram:'discipline',terms:['Line Discipline','ISIG','ICANON','Raw'],
  concept:'consoleintr() xử lý Ctrl+T và Ctrl+P trước. Sau đó ISIG quyết định việc phát tín hiệu cho Ctrl+C và Ctrl+Z. ICANON quyết định byte còn lại có đi qua xử lý dòng hay không.',
  code:[
   ['discipline',0,'Ưu tiên phím điều khiển','Tìm Ctrl+T, Ctrl+P rồi đến nhánh kiểm tra ISIG.'],
   ['discipline',1,'Chuyển byte trực tiếp','Khi ICANON tắt, kiểm tra lúc chốt byte và gọi wakeup().'],
   ['discipline',2,'Sửa dòng trong Cooked','So sánh điều kiện dừng của Ctrl+U, Ctrl+W và Backspace.'],
   ['discipline',3,'Ba điều kiện chốt','LF, Ctrl+D hoặc Input Buffer đầy đều đưa w đến e.']
  ],
  samples:[['Backspace sau ab','cooked','ab',127,6],['Ctrl+W sau a b','cooked','a b',23,6],['Raw · Ctrl+C','raw','',3,7]],
  observe:'Trong Cooked, xem echo xóa ký tự trước khi e thay đổi. Trong Raw, theo dõi byte 0x03 đến read(). Hãy dùng QEMU để thử phát tín hiệu thật.',
  answer:'Interrupt Handler có thể ngắt bất kỳ tiến trình nào và đang giữ spinlock. Nó không thể chờ bằng sleep() như luồng xử lý System Call. TTY_RAW bằng 0 nên ISIG tắt và Ctrl+C đi vào Input Buffer dưới dạng byte 3. Nếu chỉ tắt ICANON, nhánh ISIG vẫn chạy trước và gửi SIGINT khi có Foreground Process Group. Lệnh e = w không xóa gì vì khi ICANON tắt, mỗi byte được chốt ngay nên w luôn bằng e.',
  follow:'Khi nào một dòng Cooked được chốt dù chưa có Enter?',
  hint:'Khi gặp Ctrl+D hoặc khi Input Buffer đầy. Nhánh LF là điều kiện thứ ba.'
 },
 {
  diagram:'fg',terms:['Foreground Process Group','SIGTTIN','sleep()','read()'],
  concept:'consoleread() kiểm tra nhóm nào được đọc trước khi chờ byte. Khi đã có Foreground Process Group, một tiến trình thuộc nhóm khác có thể nhận SIGTTIN ngay cả lúc Input Buffer có dữ liệu.',
  code:[
   ['reader',2,'Kiểm tra quyền đọc','So sánh pgid và fgpgid trước khi xét dữ liệu. Xem nhánh đã đọc một phần và nhánh bỏ qua SIGTTIN.'],
   ['reader',0,'Ngủ khi chưa có dữ liệu','So sánh r với w rồi tìm cặp sleep_prepare() và sleep().'],
   ['reader',1,'Trả dữ liệu hoặc EOF','Ctrl+D được giữ lại cho lần đọc sau nếu lần hiện tại đã lấy dữ liệu.'],
   ['jobs',1,'Đưa job về foreground','Shell giao terminal cho nhóm của job trước khi gửi SIGCONT.']
  ],
  samples:[['Chờ Enter','cooked','',97,8],['Đọc a + Enter','cooked','a',13,8],['Ctrl+D sau a','cooked','a',4,8]],
  observe:'Các ví dụ mô phỏng tiến trình có quyền đọc. Trong bài Quyền đọc và chờ dữ liệu ở giai đoạn 2, chọn Background để xem nhánh SIGTTIN. Thử cat và fg trong QEMU để quan sát trạng thái job.',
  answer:'cat & chạy trong Background Process Group. Khi cat đọc terminal, pgid của nó khác fgpgid. Nếu chưa đọc được byte nào và không bỏ qua SIGTTIN, kernel gửi tín hiệu cho nhóm của cat. stopcheck() dừng tiến trình. fg chuyển quyền dùng terminal cho nhóm đó và gửi SIGCONT. cat có thể tiếp tục đọc.',
  follow:'Ctrl+D ngay đầu dòng khác gì Ctrl+D sau một byte?',
  hint:'Ở đầu dòng, read() trả 0. Khi đã lấy một byte, lần đọc hiện tại trả byte đó và lần đọc tiếp theo mới nhận EOF.'
 },
 {
  diagram:'output',terms:['UART','Output Buffer','ECHO'],
  concept:'Cả echo và dữ liệu từ ứng dụng đều có thể xuất hiện trên Terminal. Điểm khác biệt nằm ở nơi phát sinh byte và cách chờ UART TX sẵn sàng.',
  code:[
   ['writer',0,'Chọn đích ghi','Nếu terminal đang hiện, consolewrite() nhả cons.lock trước khi gọi uartwrite(). Nếu bị ẩn, dữ liệu đi vào obuf.'],
   ['writer',2,'Chờ truyền từ tiến trình','Mỗi vòng đăng ký chờ trên tx_chan bằng sleep_prepare(). Nếu LSR_TX_IDLE bật thì ghi THR, nếu không thì sleep() cho tới khi uartintr() gọi wakeup(&tx_chan).'],
   ['echo',0,'Phản hồi phím từ kernel','consputc() chuyển byte sang uartputc_sync(), kể cả chuỗi xóa ký tự.'],
   ['echo',3,'Chờ bận trong ngắt','Kiểm tra bit sẵn sàng truyền trong LSR trước khi ghi THR.']
  ],
  samples:[['Kernel Echo · a','cooked','',97,'tx'],['Application Output · abc','cooked','abc',13,10]],
  observe:'So sánh hai nhánh Output. Với abc + Enter, màu tím là echo từ kernel và màu xanh lá là phần ttydemo in sau read().',
  answer:'consolewrite() chạy trong ngữ cảnh tiến trình. Nó nhả cons.lock rồi gọi uartwrite(), nơi tiến trình có thể ngủ khi TX bận. Echo phát sinh trong Interrupt Handler nên consputc() gọi uartputc_sync() để kiểm tra bit sẵn sàng truyền bằng vòng lặp.',
  follow:'Khi tty1 ghi lúc tty0 đang hiển thị, byte đi đâu?',
  hint:'consolewrite() lưu byte vào obuf của tty1. switchtty() phát phần còn giữ lại khi chuyển về tty1.'
 },
 {
  diagram:'modes',terms:['Raw','ECHO','ICANON','ISIG','System Call'],
  concept:'tcsetattr() dùng ioctl với TCSETS để đổi cờ của terminal. TIOCSPGRP đổi nhóm được phép đọc. Chọn cùng phím a ở ba chế độ để tách tác dụng của ECHO và ICANON.',
  code:[
   ['ulib',0,'Từ thư viện đến ioctl','Đối chiếu tcsetattr() và tcsetpgrp() với mã yêu cầu tương ứng.'],
   ['ioctl',0,'TCSETS đổi chế độ','Khi ICANON tắt, kernel gán w = e và đánh thức bên đọc.'],
   ['ioctl',1,'TIOCSPGRP đổi nhóm','Quan sát cập nhật fgpgid và thao tác đánh thức bên đọc.'],
   ['demo',2,'ttydemo in mã phím','Trong Raw, chính ứng dụng đọc rồi in mã của từng byte.']
  ],
  samples:[['Raw · a','raw','',97,7],['Cooked · a','cooked','',97,7],['No-Echo · a','noecho','',97,7]],
  observe:'Chọn Raw rồi Tự chạy để xem read() nhận 1 byte và ttydemo in kết quả. Trong Cooked và No-Echo, read() vẫn chờ dòng.',
  answer:"TCSETS đặt TTY_RAW bằng 0. ICANON tắt nên consoleintr() chốt byte a ngay, gọi wakeup() và cho phép read() nhận byte 97. ECHO cũng tắt. Dòng key 'a' = 97 do printf() của ttydemo tạo ra.",
  follow:'Nếu chỉ tắt ECHO thì read() đã trả về sau phím a chưa?',
  hint:'Chưa. ICANON vẫn bật nên phím a còn nằm trong phần được sửa cho đến khi chốt dòng.'
 },
 {
  diagram:'tty',terms:['TTY Layer','UART','Output Buffer','Input Buffer'],
  concept:'minor xác định terminal mà tiến trình đã mở. cons.active chọn terminal nhận phím và hiển thị trên UART. Hai shell có thể giữ trạng thái riêng dù cùng dùng một UART.',
  code:[
   ['sh1',0,'Khởi chạy shell thứ hai','Xem init mở tty1 rồi thiết lập các file descriptor cho shell.'],
   ['struct',0,'Trạng thái theo terminal','Mỗi struct tty có buf, obuf, line và cờ riêng. cons.active là chỉ số dùng chung.'],
   ['out',0,'Giữ phần đầu ra mới nhất','Khi vượt dung lượng, or tăng lên để loại byte cũ nhất.'],
   ['switch',0,'Khôi phục khi đổi TTY','So sánh nhánh in lại line khi obuf trống với vòng lặp phát dữ liệu đang chờ.']
  ],
  samples:[],
  observe:'Dùng nút tty0 và tty1 trên sơ đồ dưới đây để đổi đích nhận phím. Trong QEMU, ghi lại hai giá trị counter trước và sau khi chuyển terminal.',
  answer:'Mỗi terminal có struct tty và shell riêng. cons.active quyết định nơi nhận phím từ UART. Đầu ra của terminal ẩn nằm trong obuf. Khi số byte chờ vượt 2.048, byte cũ nhất bị loại. Ctrl+T đổi terminal và switchtty() phát phần còn lại.',
  follow:'Vì sao Ctrl+C gõ ở tty0 không dừng counter đang chạy ở tty1?',
  hint:'Nhánh ISIG chọn fgpgid của terminal đang hiển thị. Nhóm của counter thuộc tty1.'
 },
 {
  diagram:'jobs',terms:['ISIG','Foreground Process Group','sleep()','SIGTTIN'],
  concept:'TTY xác định nhóm nhận tín hiệu. Kernel quản lý trạng thái từng tiến trình. Shell theo dõi job và quyết định nhóm nào được giữ terminal sau khi job dừng hoặc tiếp tục.',
  code:[
   ['signals',0,'Chọn SIGTSTP','Kiểm tra ISIG và cách lấy nhóm đích từ fgpgid.'],
   ['signals',1,'Gửi tín hiệu cho nhóm','ksignal() dùng PID âm để tìm thành viên cùng pgid rồi gọi sigdeliver().'],
   ['kProc',2,'Xử lý yêu cầu dừng','Theo dõi trạng thái của tiến trình và cách thông báo cho bên chờ.'],
   ['jobs',1,'Shell thu hồi terminal','Tìm waitpid() với WUNTRACED, tcsetpgrp() và nơi shell lưu chế độ của job.']
  ],
  samples:[],
  observe:'Chuyển từng trạng thái trên sơ đồ dưới đây. Trong QEMU, so sánh jobs sau Ctrl+Z và sau bg. Quan sát nhóm nào nhận Ctrl+C sau fg.',
  answer:'consoleintr() xử lý Ctrl+Z khi ISIG bật, gọi ksignal() cho Foreground Process Group với SIGTSTP. sigdeliver() ghi nhận yêu cầu dừng. Khi đến điểm an toàn, stopcheck() chuyển tiến trình sang STOPPED. waitpid() với WUNTRACED báo cho shell. Shell lấy lại terminal, lưu chế độ của job và khôi phục chế độ của mình.',
  follow:'bg và fg khác nhau ở thao tác nào?',
  hint:'Cả hai có thể gửi SIGCONT. fg còn khôi phục chế độ của job, giao terminal cho nhóm đó rồi chờ job. Với bg, shell tiếp tục giữ terminal.'
 }
]
