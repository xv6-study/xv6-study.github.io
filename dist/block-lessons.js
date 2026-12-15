// Teaching notes grounded in the pinned xv6 source, separate from diagram labels.
export const blockLessons={
 "lineRules": {
  "concept": "Line Discipline là bộ quy tắc nhân hệ điều hành (kernel) áp dụng cho phím bạn gõ ở terminal, nơi bạn nhập lệnh và xem phản hồi. Nó quyết định ký tự chỉ được lưu tạm hay đã sẵn sàng để chương trình đọc.",
  "purpose": "Nhờ bộ quy tắc này, các chương trình đọc theo dòng không phải tự xử lý Backspace và Enter. Ứng dụng muốn tự xử lý từng phím có thể tắt chế độ theo dòng.",
  "example": "Chạy `ttydemo cooked`. Gõ a, b, x, Backspace, d: trên màn hình còn abd, nhưng chương trình vẫn đợi. Nhấn Enter thì lần đọc có đủ chỗ sẽ nhận `abd\\n`.",
  "operation": "Khi nhận một byte, TTY ghi vào vùng nhớ tạm. Trong chế độ theo dòng, Backspace lùi vị trí soạn để bỏ ký tự chưa chốt; Enter, Ctrl+D hoặc vùng nhớ tạm đầy làm phần đang soạn sẵn sàng để đọc. Tắt chế độ theo dòng thì mỗi byte hợp lệ đã ghi được chốt ngay.",
  "illustration": [
   "Gõ a b x, xóa x, gõ d",
   "Enter chốt dòng",
   "read() nhận abd\\n"
  ],
  "terms": [
   [
    "Bộ đệm",
    "Vùng nhớ giữ tạm các byte giữa lúc nhận phím và lúc ứng dụng đọc."
   ],
   [
    "ICANON / ECHO",
    "Hai cờ bật/tắt độc lập: ICANON chọn xử lý theo dòng; ECHO chọn phản hồi phím ra màn hình."
   ],
   [
    "r, w, e",
    "r là vị trí đọc tiếp; w là ranh giới phần đã chốt; e là vị trí ghi khi còn soạn. Cả ba là chỉ số chạy trên bộ đệm vòng."
   ]
  ],
  "source": "Trong `consoleintr()`, đoạn Backspace chỉ giảm `e` nếu `e != w`; đoạn chốt gán `w = e` rồi gọi `wakeup(&t->r)` để báo cho bên đọc đang chờ. Nhánh không có `ICANON` cũng cập nhật `w`, nhưng làm ngay với từng byte được nhận; `termios.h` định nghĩa các cờ.",
  "relations": [
   [
    "tty-functions/ttyIO",
    "Input/Output giữ byte và giao cho chương trình đọc"
   ],
   [
    "tty-functions/ttyConfig",
    "Terminal Configuration chọn chế độ nhập"
   ],
   [
    "tty-functions/ttySync",
    "Synchronization bảo vệ bộ đệm và đánh thức bên đọc"
   ],
   [
    "kien-truc/drivers",
    "Device Drivers chuyển byte từ UART đến TTY"
   ]
  ],
  "refs": "console.c:346-371 console.c:317-327 console.c:329-345 console.c:25-36 console.c:247-252 termios.h:7-16 user/ttydemo.c:24-37"
 },
 "syscall": {
  "concept": "Trap là lúc bộ xử lý (CPU) tạm ngừng việc đang làm và chuyển sang mã xử lý của kernel. Một nguyên nhân gây trap là lời gọi hệ thống (system call): ứng dụng chủ động nhờ kernel làm việc thay mình.",
  "purpose": "Ứng dụng cần đọc bàn phím nhưng không được tự điều khiển thiết bị. Qua lời gọi hệ thống, kernel có thể kiểm tra quyền đọc trước khi giao dữ liệu.",
  "example": "Chạy `cat` rồi mới gõ phím. Lúc `cat` gọi `read()`, chương trình yêu cầu đọc; lúc thiết bị báo có ký tự, chính phần cứng yêu cầu CPU chú ý.",
  "operation": "Ứng dụng đặt số hiệu dịch vụ vào CPU rồi chạy lệnh `ecall` để vào kernel. Kernel xem nguyên nhân của trap: với lời gọi hệ thống, nó tra số hiệu và trả kết quả; với thông báo từ phần cứng (ngắt), nó xử lý thiết bị báo ngắt.",
  "terms": [
   [
    "`scause`",
    "Nơi CPU ghi nguyên nhân của trap. Giá trị 8 nghĩa là `ecall` từ chương trình người dùng, không phải số hiệu của `read()`."
   ],
   [
    "`a7` và `a0`",
    "Hai thanh ghi, tức ô lưu giá trị trong CPU. Khi gọi hệ thống, `a7` chứa số hiệu dịch vụ, còn `a0` nhận kết quả trả về."
   ],
   [
    "`trapframe`",
    "Vùng nhớ lưu trạng thái của chương trình khi CPU chuyển từ mã ứng dụng sang mã kernel."
   ]
  ],
  "source": "Trong `usertrap()`, nhánh `scause = 8` tăng địa chỉ trở về thêm 4 byte để không chạy lại `ecall`, rồi gọi `syscall()`. Hàm này tra `a7` đã lưu trong `trapframe` và ghi kết quả vào `a0`; ngắt thiết bị đi theo nhánh `devintr()` riêng.",
  "relations": [
   [
    "kien-truc/stub",
    "Đoạn mã gọi dịch vụ: nạp số hiệu rồi chạy `ecall`"
   ],
   [
    "kien-truc/files",
    "File System: tìm nơi đọc dữ liệu"
   ],
   [
    "kien-truc/drivers",
    "Device Drivers: xử lý ngắt từ thiết bị"
   ]
  ]
 },
 "process": {
  "concept": "Tiến trình là một lần chạy của chương trình. Kernel lưu trạng thái của từng tiến trình để biết nó đang chạy, đang chờ hay đã tạm dừng.",
  "purpose": "Nhiều lệnh có thể chạy cùng lúc, nhưng bạn muốn phím mình gõ đến đúng nơi. Nhóm các tiến trình của cùng một lệnh giúp kernel tạm dừng cả nhóm đó mà không dừng các lệnh khác.",
  "example": "Chạy `cat &` để `cat` chạy ở nền, rồi gõ `jobs`. Dòng `Stopped (tty input)` cho biết `cat` bị dừng vì thử đọc bàn phím; gõ `fg` để giao lại bàn phím cho nó.",
  "operation": "Khi `cat` xin đọc, phần quản lý terminal (TTY) so nhóm của `cat` với nhóm được quyền đọc. Nếu khác, TTY thường gửi yêu cầu dừng cho nhóm của `cat`; khi bạn gõ `fg`, trình nhận lệnh (shell) giao quyền đọc trước rồi mới cho nhóm chạy tiếp.",
  "terms": [
   [
    "`struct proc`",
    "Bản ghi của một tiến trình. `pid` là số hiệu riêng, `pgid` là số hiệu nhóm, `state` cho biết trạng thái."
   ],
   [
    "`fgpgid`",
    "Số hiệu nhóm ở tiền cảnh, tức nhóm được đọc từ terminal này. TTY giữ giá trị đó, không phải từng tiến trình."
   ],
   [
    "Tín hiệu",
    "Thông báo điều khiển tiến trình. `SIGTTIN` mặc định yêu cầu dừng vì đọc terminal từ nền; `SIGCONT` cho phép chạy tiếp."
   ]
  ],
  "source": "Trong `consoleread()`, khi đã có nhóm tiền cảnh và `cat` ở nền, `ksignal(-p->pgid, SIGTTIN)` dùng dấu âm để chọn cả nhóm. `stopcheck()` mới là nơi tiến trình chuyển sang `STOPPED`, chứ phép so sánh hai số hiệu không tự dừng nó.",
  "relations": [
   [
    "tty-functions/ttyJobs",
    "TTY: kiểm tra nhóm có quyền đọc"
   ],
   [
    "user-space/jobs",
    "Shell: theo dõi lệnh và xử lý `fg`"
   ]
  ],
  "refs": "kernel/proc/proc.h:79-94 kernel/proc/proc.c:727-749 kernel/proc/signal.h:5-20 kernel/tty/console.c:132-145 kernel/proc/sysproc.c:110-161 kernel/proc/proc.c:801-829 user/sh.c:287-299"
 },
 "memory": {
  "concept": "Kernel chia bộ nhớ làm việc (RAM) thành các phần nhỏ gọi là trang. Nó theo dõi trang nào còn trống và quy định mỗi địa chỉ mà chương trình dùng sẽ dẫn tới đâu.",
  "purpose": "Cấp phát trang giúp tránh giao nhầm cùng một vùng RAM cho hai mục đích khác nhau. Quy định cách truy cập còn giúp kernel bảo vệ mã lệnh khỏi bị ghi đè.",
  "example": "Khi bạn gõ `a`, đọc từ cổng nối tiếp UART lấy ký tự từ thiết bị. Lưu `a` vào vùng nhớ tạm của terminal lại là ghi vào RAM, dù cả hai thao tác đều dùng địa chỉ.",
  "operation": "Kernel lập bảng cho CPU biết mỗi địa chỉ ứng với vùng RAM hay thiết bị nào và được phép làm gì ở đó. Khi truy cập, CPU dùng thông tin này để kiểm tra quyền và xác định đích.",
  "terms": [
   [
    "Bảng trang",
    "Bảng nối địa chỉ mà chương trình dùng (địa chỉ ảo) với địa chỉ phần cứng (địa chỉ vật lý), kèm quyền truy cập."
   ],
   [
    "MMIO",
    "Cách điều khiển thiết bị bằng cách đọc hoặc ghi ở các địa chỉ dành riêng cho thiết bị."
   ],
   [
    "`freelist`",
    "Danh sách các trang RAM chưa cấp phát."
   ]
  ],
  "source": "`kinit()` chuẩn bị các trang trống; `kvmmake()` lập bảng trang cho kernel, cho phép đọc và chạy vùng mã nhưng không cho ghi. Vùng `UART0` được phép đọc và ghi để giao tiếp với thiết bị, còn `buf` trong `struct tty` giữ 128 byte đầu vào trong RAM.",
  "relations": [
   [
    "kien-truc/ram",
    "RAM: nơi cấp các trang bộ nhớ"
   ],
   [
    "kien-truc/uart",
    "UART0: thiết bị có địa chỉ riêng"
   ],
   [
    "tty/input",
    "Bộ đệm đầu vào: nơi lưu ký tự đã nhận"
   ]
  ]
 },
 "files": {
  "concept": "Hệ thống tệp tổ chức dữ liệu thành tệp và thư mục. Trong xv6, chương trình còn có thể mở một thiết bị như terminal và dùng cùng cách đọc, ghi như với tệp.",
  "purpose": "Một chương trình có thể xử lý dữ liệu mà không phải tự biết cách đọc đĩa hay cách nhận ký tự từ bàn phím.",
  "example": "`cat README` in nội dung tệp có sẵn. Chạy `cat` không kèm tên tệp ngay tại dấu nhắc thì nó chờ bạn gõ, dù cả hai trường hợp đều gọi `read()`.",
  "operation": "Khi mở một tệp, chương trình nhận một số nhỏ để chỉ tệp đó. Mỗi lần đọc, kernel tra số này trong danh sách tệp đã mở của chương trình, kiểm tra quyền đọc rồi chọn cách đọc theo loại tệp.",
  "terms": [
   [
    "File descriptor (fd)",
    "Số mà chương trình dùng để chỉ một tệp đang mở. Số 0 là đầu vào chuẩn, thường nối với terminal."
   ],
   [
    "Inode",
    "Bản ghi mô tả một tệp, gồm kích thước và thông tin để tìm dữ liệu trên đĩa."
   ],
   [
    "`devsw`",
    "Bảng hàm xử lý thiết bị. Số `major` chọn nhóm hàm; số `minor` cho biết thiết bị cụ thể, chẳng hạn terminal nào."
   ]
  ],
  "source": "`sys_read()` tra fd rồi gọi `fileread()`. Với tệp thường, `readi()` đọc từ vị trí hiện tại; với terminal, nhánh thiết bị (`FD_DEVICE`) tra `devsw[major].read` để gọi `consoleread()` và truyền `minor` để chọn đúng terminal.",
  "relations": [
   [
    "kien-truc/syscall",
    "System Call: nhận yêu cầu `read()`"
   ],
   [
    "kien-truc/tty",
    "TTY Layer: đọc dữ liệu từ terminal"
   ],
   [
    "kien-truc/disk",
    "VirtIO: lưu các khối dữ liệu của tệp"
   ]
  ],
  "refs": "kernel/fs/file.c:117-135 kernel/trap/syscall.c:148-163 kernel/fs/sysfile.c:68-80 kernel/fs/file.h:33-42 kernel/fs/file.c:104-113 kernel/fs/file.c:145-159 kernel/tty/console.c:388-393"
 },
 "shared": {
  "concept": "Đây là các định nghĩa và hàm mà nhiều phần của kernel có thể dùng lại. Chúng không tạo thành một bước riêng mà mọi ký tự phải đi qua.",
  "purpose": "Chẳng hạn, khi hai CPU cùng sửa một danh sách, mỗi CPU có thể thấy dữ liệu mà bên kia chưa sửa xong. Cơ chế khóa cho phép từng bên cập nhật trọn vẹn trước khi bên còn lại vào.",
  "example": "Nếu hai CPU cùng nhìn thấy một trang RAM trống ở đầu danh sách, cả hai có thể cấp phát cùng trang ấy. Nhờ khóa, CPU thứ hai chỉ xem danh sách sau khi CPU thứ nhất đã lấy trang ra.",
  "operation": "Mỗi phần chọn một khóa cho dữ liệu cần bảo vệ: lấy khóa, sửa dữ liệu, rồi trả khóa. Hai phần có thể dùng chung cách khóa mà không phải chờ nhau nếu chúng dùng hai khóa riêng.",
  "terms": [
   [
    "`arch/`",
    "Định nghĩa gắn với bộ xử lý RISC-V, như cách đọc thanh ghi và địa chỉ của thiết bị."
   ],
   [
    "`lock/`",
    "Các cơ chế phối hợp khi dùng chung dữ liệu. Với khóa kiểu spinlock, CPU thử lấy khóa liên tục cho đến khi được."
   ],
   [
    "`lib/`",
    "Hàm tiện ích dùng lại trong kernel, như in thông báo hoặc điền một giá trị vào vùng nhớ."
   ]
  ],
  "source": "Trong `consolewrite()`, `cons.lock` bảo vệ việc cập nhật dòng chữ và vùng đệm của terminal. Trong `kalloc()`, `kmem.lock` bảo vệ danh sách trang trống; cả hai đều dùng `acquire()` để lấy khóa và `release()` để trả khóa.",
  "relations": [
   [
    "tty-functions/ttySync",
    "TTY: phối hợp bên nhận và bên đọc ký tự"
   ],
   [
    "kien-truc/memory",
    "Memory: quản lý các trang RAM trống"
   ]
  ],
  "refs": "Makefile:4-31 kernel/tty/console.c:87-106 kernel/mm/kalloc.c:21-31 kernel/mm/kalloc.c:65-77 kernel/lock/spinlock.c:19-48"
 },
 "core": {
  "concept": "Khởi tạo kernel là giai đoạn chuẩn bị để hệ điều hành có thể chạy chương trình đầu tiên. Trong xv6, `main()` đảm nhiệm phần chuẩn bị sau khi CPU chuyển sang chế độ chạy kernel.",
  "purpose": "Để chạy chương trình, kernel cần bộ nhớ và chỗ ghi trạng thái của mỗi lần chạy (tiến trình). Nếu nhiều CPU khởi động cùng lúc, chúng còn phải phối hợp để không tạo lại các dữ liệu dùng chung.",
  "example": "Ngay khi thấy `xv6 kernel is booting`, bạn biết kernel đã có cách in chữ ra terminal. Lúc ấy nó vẫn chưa tạo tiến trình người dùng đầu tiên.",
  "operation": "CPU số 0 thiết lập các phần dùng chung, tạo tiến trình đầu tiên rồi báo đã sẵn sàng. Các CPU khác đợi thông báo này mới hoàn tất thiết lập riêng; sau đó mỗi CPU chọn tiến trình sẵn sàng để chạy.",
  "terms": [
   [
    "S-mode",
    "Chế độ đặc quyền mà CPU dùng để chạy phần chính của kernel xv6."
   ],
   [
    "Hart",
    "Một luồng thực thi phần cứng của RISC-V. Trong `main()`, mỗi hart được xem như một CPU có số hiệu riêng."
   ],
   [
    "Bộ lập lịch",
    "Phần kernel chọn tiến trình nào sẽ được dùng CPU tiếp theo."
   ]
  ],
  "source": "Trong `main()`, chỉ nhánh `cpuid() == 0` gọi `consoleinit()`, chuẩn bị bộ nhớ và gọi `userinit()` trước khi đặt cờ `started`. Mọi CPU đều đi tới `scheduler()`: phần chuẩn bị chỉ diễn ra lúc khởi động, còn việc lập lịch tiếp tục khi máy chạy.",
  "relations": [
   [
    "kien-truc/boot",
    "Mã khởi động: chuyển sang S-mode và vào `main()`"
   ],
   [
    "kien-truc/memory",
    "Memory: chuẩn bị bộ nhớ cho kernel"
   ],
   [
    "kien-truc/process",
    "Processes: quản lý tiến trình để lập lịch"
   ]
  ]
 },
 "init": {
  "concept": "init là chương trình người dùng đầu tiên mà nhân xv6 nạp. Nó khởi chạy shell, tức chương trình đọc và thực hiện lệnh bạn gõ.",
  "purpose": "Mỗi bàn điều khiển ảo (terminal) cần một phiên nhận lệnh riêng. Vì vậy console và tty1 có hai shell độc lập.",
  "example": "Gõ exit ở console để thoát shell. init mở lại shell trên console, còn shell ở tty1 vẫn chạy.",
  "operation": "init tạo tiến trình con bằng fork(), rồi tiến trình con chạy sh bằng exec(). Trong sh, jobs liệt kê công việc, fg đưa một việc ra tiền cảnh, còn bg cho việc đang dừng chạy tiếp ở nền.",
  "terms": [
   [
    "Tiến trình",
    "Một lần chạy của chương trình. Hai shell dùng cùng mã sh nhưng là hai tiến trình riêng."
   ],
   [
    "Công việc (job)",
    "Một lệnh hoặc nhóm lệnh mà shell theo dõi cùng nhau."
   ],
   [
    "Tiền cảnh",
    "Công việc ở tiền cảnh được quyền đọc những gì bạn gõ trên bàn điều khiển đó."
   ]
  ],
  "source": "Trong user/init.c, tìm hai chỗ main() gọi startsh(): lúc khởi động và sau khi wait() báo shell đã thoát. Trong user/sh.c, xem các nhánh jobs, fg và bg.",
  "relations": [
   [
    "user-space/shell",
    "Shell đọc lệnh thế nào?"
   ],
   [
    "user-space/jobs",
    "Cách shell quản lý công việc"
   ]
  ]
 },
 "apps": {
  "concept": "cat, echo và grep là những chương trình riêng chạy trong xv6. Khi bạn gõ tên một chương trình, shell đọc lệnh rồi khởi chạy nó.",
  "purpose": "Mỗi chương trình làm một việc cụ thể, như chép dữ liệu hoặc tìm dòng chứa một từ. Chương trình nhờ nhân xv6 đọc và ghi thay vì tự điều khiển thiết bị.",
  "example": "Chạy cat không kèm tên tệp, gõ hello rồi nhấn Enter. Nếu bật chế độ hiện ký tự khi gõ, bạn thấy hello hai lần: lần đầu do bàn điều khiển hiện lại, lần sau do cat in ra.",
  "operation": "Khi không có tên tệp, cat đọc từ đầu vào chuẩn (số 0). Đọc được bao nhiêu byte, nó ghi bấy nhiêu byte ra đầu ra chuẩn (số 1).",
  "terms": [
   [
    "Bộ mô tả tệp (fd)",
    "Số mà chương trình dùng để chỉ nơi đọc hoặc ghi. Khi chạy cat trực tiếp, cả 0 và 1 thường trỏ đến bàn điều khiển."
   ],
   [
    "Echo",
    "Chế độ hiện lại ký tự ngay khi bạn gõ, khác với lệnh echo dùng để in văn bản."
   ]
  ],
  "source": "Trong user/cat.c, tìm cat(0) trong main(), rồi xem vòng lặp read() và write() trong cat(). Dòng write(1, buf, n) tạo lần in thứ hai.",
  "relations": [
   [
    "tty/echo",
    "Vì sao chữ hiện ngay khi gõ?"
   ],
   [
    "tty/reader",
    "Khi nào cat nhận được dòng đã gõ?"
   ]
  ]
 },
 "stub": {
  "concept": "Thư viện là tập hợp hàm mà nhiều chương trình dùng chung. Khi cần nhờ nhân xv6 làm việc, chương trình gửi một yêu cầu gọi là lời gọi hệ thống.",
  "purpose": "Một đoạn mã ngắn gọi là stub chuyển yêu cầu từ chương trình vào nhân. Nhờ vậy, người viết chương trình C không phải tự viết các lệnh máy cho mỗi lần gọi.",
  "example": "Để xem chế độ nhập của bàn điều khiển, chương trình gọi tcgetattr(). Hàm thư viện này gọi ioctl() với yêu cầu TCGETS.",
  "operation": "Stub của ioctl đặt số 28 vào thanh ghi a7 rồi chạy lệnh ecall để vào nhân. Nhân đọc a7 để chọn hàm xử lý và đặt kết quả trả về vào a0.",
  "terms": [
   [
    "Thanh ghi",
    "Chỗ lưu một giá trị ngay trong bộ xử lý, chẳng hạn a7 giữ số hiệu lời gọi hệ thống."
   ],
   [
    "TCGETS",
    "Mã yêu cầu đọc cấu hình bàn điều khiển. Số 28 chọn ioctl, còn TCGETS chỉ rõ việc ioctl cần làm."
   ]
  ],
  "source": "Xem tcgetattr() trong ulib.c và cách entry() trong usys.pl sinh mã ioctl cho usys.S. Đối chiếu SYS_ioctl trong syscall.h với cách syscall() đọc a7 trong syscall.c.",
  "relations": [
   [
    "user-space/ulib",
    "Các hàm thiết lập terminal"
   ],
   [
    "kien-truc/syscall",
    "Nhân nhận lời gọi hệ thống thế nào?"
   ]
  ],
  "refs": "user/ulib.c:165-177 user/usys.pl:9-29 user/usys.pl:46-51 Makefile:110-121 kernel/trap/syscall.h:1-29 kernel/trap/syscall.c:148-163"
 },
 "userFsTools": {
  "concept": "Hệ thống tệp là cách xv6 tổ chức dữ liệu thành tệp và thư mục. Bạn dùng các lệnh ở phía người dùng để nhờ nhân xv6 thao tác với chúng.",
  "purpose": "Dùng ls để xem nội dung thư mục và mkdir để tạo thư mục. ln thêm một tên cho cùng một tệp, còn rm gỡ một tên.",
  "example": "Nếu chưa có thư mục lab, gõ mkdir lab rồi gõ ls. Khi tạo thành công, bạn sẽ thấy lab trong danh sách.",
  "operation": "Chương trình mkdir lấy tên lab từ dòng lệnh và gọi mkdir(\"lab\"). Trong nhân, sys_mkdir() gọi create() với mã T_DIR để tạo thư mục.",
  "terms": [
   [
    "Đối số",
    "Thông tin bạn đưa cho lệnh. Trong mkdir lab, lab là đối số chỉ tên thư mục."
   ],
   [
    "T_DIR",
    "Ký hiệu trong mã xv6 cho biết đối tượng cần tạo là thư mục."
   ]
  ],
  "source": "Đối chiếu main() trong user/mkdir.c với sys_mkdir() trong kernel/fs/sysfile.c. Bên gọi truyền tên thư mục, bên nhân mới gọi create().",
  "relations": [
   [
    "kien-truc/stub",
    "Lệnh gửi yêu cầu vào nhân thế nào?"
   ],
   [
    "kien-truc/files",
    "Hệ thống tệp trong nhân"
   ]
  ],
  "refs": "user/mkdir.c:5-23 kernel/fs/sysfile.c:398-412 Makefile:138-164"
 },
 "userTests": {
  "concept": "Một bài kiểm thử so sánh hành vi thực tế với kết quả mong đợi. usertests và forktest là hai chương trình chạy bên trong xv6 để kiểm tra nhân.",
  "purpose": "Cần kiểm tra cả lúc hệ thống hết tài nguyên. Khi không thể tạo thêm tiến trình con, nhân phải báo lỗi cho chương trình đang yêu cầu.",
  "example": "Gõ forktest trong xv6. Nếu mọi kiểm tra đều đạt, chương trình in fork test OK.",
  "operation": "forktest gọi fork() liên tiếp đến khi không tạo thêm được tiến trình con, rồi dùng wait() để thu hồi từng tiến trình đã thoát. Riêng test-jobctl.py chạy bên ngoài xv6, trên máy chạy QEMU.",
  "terms": [
   [
    "Tiến trình con",
    "Một lần chạy mới được tạo từ tiến trình đang gọi fork()."
   ],
   [
    "QEMU",
    "Phần mềm mô phỏng máy tính để chạy xv6. Chương trình Python bên ngoài có thể gửi lệnh vào máy mô phỏng này."
   ]
  ],
  "source": "Trong user/forktest.c, tìm vòng lặp gọi fork() trong forktest(). Đối chiếu với __init__() trong test-jobctl.py: mã Python chạy make qemu rồi đợi dấu nhắc lệnh.",
  "relations": [
   [
    "kien-truc/process",
    "Nhân tạo và thu hồi tiến trình"
   ],
   [
    "user-space/jobs",
    "Shell theo dõi công việc thế nào?"
   ]
  ],
  "refs": "user/forktest.c:16-24 user/usertests.c:11-18 Makefile:138-164 test-jobctl.py:33-43"
 },
 "firmware": {
  "concept": "Boot ROM là đoạn mã khởi động do QEMU cung cấp, được CPU chạy khi bật máy ảo. Nó không phải mã xv6 trong entry.S hay start.c.",
  "purpose": "Chuyển CPU từ điểm khởi động của máy ảo sang điểm vào của kernel đã được QEMU nạp.",
  "example": "Chạy make qemu với -bios none: QEMU không nạp OpenSBI, chương trình hỗ trợ khởi động mặc định, nhưng CPU vẫn chạy Boot ROM trước khi tới _entry.",
  "operation": "QEMU nạp ảnh kernel bằng -kernel. CPU chạy Boot ROM ở 0x00001000 rồi chuyển tới _entry ở 0x80000000, trong M-mode (chế độ đặc quyền cao nhất).",
  "terms": [
   [
    "OpenSBI",
    "Firmware RISC-V làm cầu nối giữa hệ điều hành và một số chức năng đặc quyền; cấu hình này không nạp ảnh mặc định."
   ],
   [
    "Điểm vào",
    "Địa chỉ của lệnh đầu tiên mà CPU chạy khi chuyển sang một chương trình."
   ]
  ],
  "source": "Makefile đặt -bios none và -kernel. memlayout.h ghi sơ đồ địa chỉ; entry.S và kernel.ld xác nhận _entry ở 0x80000000. Mã ROM thuộc QEMU, không có trong repo xv6.",
  "relations": [
   [
    "kien-truc/boot",
    "Boot ROM chuyển quyền cho mã khởi động xv6"
   ],
   [
    "kien-truc/cpu",
    "CPU thực thi Boot ROM rồi đến _entry"
   ]
  ],
  "refs": "Makefile:183-193 kernel/arch/memlayout.h:3-17 kernel/boot/entry.S:1-19 kernel/boot/start.c:13-33 kernel/boot/kernel.ld:1-12"
 },
 "boot": {
  "concept": "entry.S và start.c là mã của kernel xv6 chạy trong M-mode (chế độ đặc quyền cao nhất), không phải firmware QEMU.",
  "purpose": "Chuẩn bị từng hart, tức một luồng thực thi phần cứng, để chạy main() trong S-mode, chế độ dành cho kernel này.",
  "example": "Với 3 hart mặc định, _entry dùng ID của từng hart để đặt con trỏ ngăn xếp riêng; cả 3 sau đó đều vào main().",
  "operation": "_entry đặt ngăn xếp rồi gọi start(). start() đặt chế độ đích là S-mode, ghi địa chỉ main() vào mepc, chuẩn bị xử lý ngắt và thực thi mret để chuyển sang main().",
  "terms": [
   [
    "Ngăn xếp",
    "Vùng nhớ dùng khi gọi hàm, lưu thông tin như địa chỉ quay về."
   ],
   [
    "mepc",
    "Thanh ghi giữ địa chỉ lệnh mà mret sẽ chuyển tới."
   ],
   [
    "mret",
    "Lệnh RISC-V chuyển đến địa chỉ trong mepc và dùng chế độ đích đã đặt."
   ]
  ],
  "source": "entry.S:6–19 đặt ngăn xếp rồi gọi start(); start.c:13–33 và 43–52 chuẩn bị bước chuyển M → S. main.c:9–31 bắt đầu phần khởi tạo S-mode.",
  "relations": [
   [
    "kien-truc/firmware",
    "Boot ROM là bước chạy trước _entry"
   ],
   [
    "kien-truc/core",
    "mret chuyển sang main() trong S-mode"
   ]
  ]
 },
 "cpu": {
  "concept": "CPU ảo thực thi lệnh RISC-V. Mỗi hart là một luồng thực thi phần cứng có bộ thanh ghi riêng.",
  "purpose": "Chạy mã chương trình và mã kernel; khi có ngắt, chuyển sang trình xử lý rồi có thể tiếp tục việc đang làm.",
  "example": "Khi UART báo có byte mới, một hart đủ điều kiện nhận ngắt ngoài. CPU không đọc ký tự từ ngắt; trình xử lý kernel mới đọc byte từ UART.",
  "operation": "Khi nhận ngắt ngoài ở S-mode, CPU lưu nguyên nhân và địa chỉ quay lại, rồi chuyển theo stvec, thanh ghi giữ địa chỉ lối vào trình xử lý. Kernel xem scause để nhận ra loại ngắt và hỏi PLIC để biết thiết bị.",
  "terms": [
   [
    "Hart",
    "Một luồng thực thi phần cứng; trong đồ án này Makefile mặc định yêu cầu QEMU tạo 3 hart."
   ],
   [
    "scause",
    "Thanh ghi ghi loại sự kiện khiến CPU chuyển sang xử lý trong S-mode."
   ],
   [
    "sepc",
    "Thanh ghi giữ địa chỉ lệnh để quay lại sau khi xử lý."
   ]
  ],
  "source": "Makefile:183–187 đặt CPUS mặc định là 3. trap.c:25–30 đặt lối vào khi đang ở trong kernel; 143–157 đọc nguyên nhân và chuyển sang xử lý ngắt thiết bị.",
  "relations": [
   [
    "kien-truc/plic",
    "PLIC báo ngắt ngoài cho hart"
   ],
   [
    "kien-truc/syscall",
    "Kernel phân biệt ngắt ngoài với yêu cầu từ chương trình"
   ]
  ],
  "refs": "Makefile:183-188 kernel/drivers/plic.c:19-30 kernel/trap/trap.c:143-157 kernel/trap/trap.c:25-30"
 },
 "ram": {
  "concept": "RAM là bộ nhớ làm việc của máy ảo. Ở cấu hình này, xv6 dùng vùng 128 MiB bắt đầu từ 0x80000000.",
  "purpose": "Giữ mã và dữ liệu đang chạy, như bảng trang, dữ liệu tiến trình và bộ đệm TTY. Đây không phải đĩa chứa fs.img.",
  "example": "Khi gõ a trong chế độ nhập theo dòng, consoleintr() lưu byte vào buf[] của terminal đang chọn. buf[] nằm trong RAM, không nằm trong thanh ghi UART.",
  "operation": "Kernel giữ phần RAM chứa ảnh kernel, rồi đưa các trang còn lại từ sau ảnh kernel tới trước PHYSTOP vào bộ cấp phát. Bảng trang xác định địa chỉ nào được truy cập và theo quyền nào.",
  "terms": [
   [
    "Trang nhớ",
    "Một khối bộ nhớ mà kernel cấp phát hoặc ánh xạ; trên xv6 này mỗi trang là 4 KiB."
   ],
   [
    "PHYSTOP",
    "Mốc cuối trên của vùng RAM xv6 sử dụng, không phải địa chỉ của byte cuối cùng."
   ]
  ],
  "source": "Makefile:187 đặt -m 128M; memlayout.h:40–44 đặt KERNBASE và PHYSTOP. vm.c:38–43 ánh xạ RAM; kalloc.c:26–31 dùng PHYSTOP để cấp phát.",
  "relations": [
   [
    "kien-truc/memory",
    "Kernel cấp phát và ánh xạ các trang RAM"
   ],
   [
    "tty/input",
    "Bộ đệm đầu vào TTY nằm trong RAM"
   ],
   [
    "kien-truc/disk",
    "Đĩa lưu fs.img, không phải bộ nhớ làm việc"
   ]
  ],
  "refs": "kernel/arch/memlayout.h:40-44 Makefile:187-190 kernel/mm/vm.c:38-47 kernel/mm/kalloc.c:26-40"
 },
 "uart": {
  "concept": "UART0 là cổng nối tiếp ảo kiểu 16550A, chuyển từng byte giữa terminal của QEMU và xv6.",
  "purpose": "Nhận byte người dùng gõ và phát byte hiển thị. Chính TTY, không phải UART, quyết định xử lý phím hay gom thành dòng.",
  "example": "Gõ a: UART báo ngắt, driver đọc byte từ RHR rồi đưa nó cho consoleintr(). Khi cần hiện lại ký tự, driver ghi byte vào THR, thanh ghi phát.",
  "operation": "Driver đọc LSR, thanh ghi trạng thái, để biết có byte chờ nhận hay có thể phát tiếp. Nó dùng MMIO, tức truy cập thanh ghi thiết bị qua địa chỉ, tại vùng bắt đầu ở 0x10000000.",
  "terms": [
   [
    "RHR",
    "Thanh ghi nhận; đọc nó để lấy byte đang chờ."
   ],
   [
    "THR",
    "Thanh ghi phát; ghi byte vào đây để gửi."
   ],
   [
    "IRQ 10",
    "Mã ngắt UART0 mà PLIC trả về, không phải giá trị của byte."
   ]
  ],
  "source": "memlayout.h:20–22 định nghĩa địa chỉ UART0 và IRQ; uart.c:14–39 định nghĩa thanh ghi. uart.c:122–155 đọc byte và chuyển cho consoleintr().",
  "relations": [
   [
    "kien-truc/plic",
    "PLIC báo UART0 bằng IRQ 10"
   ],
   [
    "kernel/kUART",
    "Driver UART đọc và gửi byte"
   ],
   [
    "kien-truc/tty",
    "TTY quyết định xử lý byte nhận"
   ]
  ]
 },
 "disk": {
  "concept": "VirtIO Block là đĩa ảo mà QEMU nối với tệp fs.img. Nó đọc và ghi theo khối dữ liệu thay vì hiểu tên tệp.",
  "purpose": "Cung cấp nơi lưu tệp và chương trình. Kernel dùng File System để hiểu các khối đó là thư mục, nội dung tệp hay dữ liệu quản lý.",
  "example": "Khi chạy cat, nếu các khối chứa chương trình chưa có trong bộ đệm, kernel lấy chúng từ fs.img qua driver VirtIO; không đọc chúng từ UART.",
  "operation": "Driver ghi yêu cầu vào hàng đợi chia sẻ rồi báo thiết bị qua thanh ghi. Khi hoàn tất, thiết bị báo IRQ 1; trình xử lý đánh thức bên đang chờ kết quả.",
  "terms": [
   [
    "fs.img",
    "Tệp ảnh đĩa trên máy chạy QEMU, chứa hệ thống tệp của xv6."
   ],
   [
    "Hàng đợi chia sẻ",
    "Vùng nhớ để kernel gửi yêu cầu và thiết bị báo yêu cầu nào đã xong."
   ],
   [
    "IRQ 1",
    "Mã PLIC trả về khi nguồn ngắt là đĩa VirtIO."
   ]
  ],
  "source": "Makefile:187–190 gắn fs.img. virtio_disk.c:62–87 nhận diện và cấu hình thiết bị; trap.c:199–209 chọn virtio_disk_intr() khi PLIC trả về mã của đĩa.",
  "relations": [
   [
    "kien-truc/files",
    "File System tổ chức dữ liệu trên đĩa thành tệp"
   ],
   [
    "kernel/kDisk",
    "Driver gửi yêu cầu và nhận kết quả đọc/ghi"
   ],
   [
    "kien-truc/plic",
    "PLIC báo ngắt của đĩa bằng IRQ 1"
   ]
  ],
  "refs": "Makefile:187-193 kernel/drivers/virtio_disk.c:62-87 kernel/trap/trap.c:199-209 kernel/drivers/virtio_disk.c:280-296 kernel/drivers/virtio_disk.c:301-329"
 },
 "plic": {
  "concept": "PLIC là bộ điều phối ngắt ngoài: nhận yêu cầu từ thiết bị và báo CPU có việc cần xử lý. Nó không giữ byte của UART.",
  "purpose": "Giúp kernel biết thiết bị nào đang yêu cầu xử lý, chẳng hạn UART0 hay đĩa VirtIO.",
  "example": "Khi gõ a, đọc PLIC cho biết mã ngắt 10. Để lấy byte a, driver phải đọc thanh ghi nhận RHR của UART.",
  "operation": "Kernel đặt ưu tiên và bật từng nguồn ngắt cho từng hart (luồng thực thi phần cứng). Khi CPU báo ngắt ngoài, kernel đọc thanh ghi claim để lấy mã thiết bị; xử lý xong thì ghi lại mã để báo hoàn tất.",
  "terms": [
   [
    "IRQ",
    "Trong sơ đồ này, số nhận diện nguồn ngắt; UART0 là 10, VirtIO là 1."
   ],
   [
    "Claim / complete",
    "Đọc để nhận nguồn cần xử lý; ghi lại mã để thông báo đã xử lý xong."
   ]
  ],
  "source": "plic.c:11–30 đặt ưu tiên và bật nguồn ngắt, còn 32–47 đọc và ghi thanh ghi claim/complete. trap.c:199–217 dùng mã để chọn đúng trình xử lý.",
  "relations": [
   [
    "kien-truc/uart",
    "UART0 là nguồn IRQ 10 và là nơi chứa byte nhận"
   ],
   [
    "kien-truc/disk",
    "Đĩa VirtIO là nguồn IRQ 1"
   ],
   [
    "kien-truc/cpu",
    "CPU tiếp nhận ngắt, kernel hỏi PLIC để xác định nguồn"
   ]
  ]
 },
 "tty": {
  "concept": "TTY là phần của nhân xv6 nối chương trình với nơi bạn gõ lệnh và xem kết quả, gọi là terminal.",
  "purpose": "Chương trình có thể đọc, ghi và chọn cách nhập mà không cần tự điều khiển thiết bị.",
  "example": "Chạy ttydemo cooked rồi gõ a. Bạn thấy a ngay, nhưng chương trình vẫn chờ bạn nhấn Enter.",
  "operation": "Trình điều khiển chuyển ký tự cho TTY. TTY áp dụng quy tắc nhập của phiên đang hiện rồi cho chương trình đọc phần đã chốt.",
  "terms": [
   [
    "Phiên",
    "Một terminal ảo có cấu hình riêng, như tty0 hoặc tty1."
   ],
   [
    "Chốt dữ liệu",
    "Đánh dấu phần đã nhập mà chương trình được phép đọc."
   ],
   [
    "Cooked",
    "Chế độ cho phép sửa dòng và hiện lại ký tự khi gõ."
   ]
  ],
  "source": "Trong console.c, struct tty lưu trạng thái từng phiên. consoleinit() đăng ký các hàm đọc, ghi và cấu hình terminal.",
  "relations": [
   [
    "kien-truc/drivers",
    "Ai lấy ký tự từ thiết bị?"
   ],
   [
    "tty-functions/ttyPurpose",
    "TTY đảm nhận những việc gì?"
   ],
   [
    "kien-truc/files",
    "read() tìm đến TTY bằng cách nào?"
   ]
  ]
 },
 "drivers": {
  "concept": "Trình điều khiển (driver) là phần mã trong nhân giao tiếp với một thiết bị cụ thể, như cổng nối tiếp UART hay đĩa ảo VirtIO.",
  "purpose": "Thay vì tự tìm cách đọc từng loại thiết bị, các phần khác của nhân chỉ cần gọi hàm của driver tương ứng.",
  "example": "Khi bạn gõ a, nhân nhận số 10 từ bộ điều khiển ngắt PLIC, tức là UART cần được phục vụ. Chữ a nằm ở UART, không nằm ở PLIC.",
  "operation": "Nhân hỏi PLIC xem thiết bị nào báo ngắt rồi gọi đúng driver. Nếu UART có dữ liệu, driver đọc từng byte và chuyển cho TTY.",
  "terms": [
   [
    "Ngắt",
    "Tín hiệu yêu cầu bộ xử lý tạm chuyển sang xử lý một sự kiện."
   ],
   [
    "UART",
    "Cổng nối tiếp dùng để thu và phát dữ liệu của terminal."
   ],
   [
    "Thanh ghi",
    "Vị trí trong thiết bị mà driver đọc hoặc ghi để trao đổi dữ liệu hay kiểm tra trạng thái."
   ]
  ],
  "source": "Trong trap.c, devintr() chọn driver theo số ngắt. Trong uart.c, uartgetc() đọc thanh ghi nhận RHR, còn uartintr() chuyển byte cho consoleintr().",
  "relations": [
   [
    "kien-truc/plic",
    "Lấy số ngắt ở đâu?"
   ],
   [
    "kien-truc/uart",
    "Byte đến từ thanh ghi nào?"
   ],
   [
    "kien-truc/tty",
    "Ai quyết định có chờ Enter?"
   ]
  ],
  "refs": "uart.c:122-155 trap.c:199-217 plic.c:32-47 memlayout.h:20-26 uart.c:14-39 plic.c:11-30 virtio_disk.c:62-82 console.c:386-393"
 },
 "ttyPurpose": {
  "concept": "Ba nhánh cho biết TTY quản lý dữ liệu, quản lý từng phiên và phối hợp với các chương trình đang chạy. Đây là ba nhóm trách nhiệm, không phải ba bước nối tiếp.",
  "purpose": "Khi gặp một phím, bạn có thể hỏi: phím này thuộc phiên nào, được xử lý ra sao và chương trình nào nhận được nó?",
  "example": "Trên tty0, chạy ttydemo cooked rồi gõ a và nhấn Enter. Cùng một lần nhấn Enter, TTY vừa chốt dòng của tty0 vừa báo cho bên đang chờ đọc.",
  "operation": "TTY chọn phiên đang hiện và xét chế độ nhập. Khi dữ liệu sẵn sàng, TTY đánh thức các tiến trình đang chờ đọc trên phiên đó.",
  "terms": [
   [
    "Phiên",
    "Một nơi nhập lệnh và xem kết quả, chẳng hạn tty0 hoặc tty1."
   ],
   [
    "Tiến trình",
    "Một lần chạy của chương trình mà nhân đang quản lý."
   ],
   [
    "Chốt dòng",
    "Đánh dấu phần vừa soạn là đã sẵn sàng để đọc."
   ]
  ],
  "source": "Trong console.c, cùng một hàm consoleintr() chọn phiên, lưu ký tự và gọi wakeup() khi chốt dòng.",
  "relations": [
   [
    "tty-functions/dataManagement",
    "Phím vừa gõ đi đâu?"
   ],
   [
    "tty-functions/terminalManagement",
    "Phiên nào nhận phím?"
   ],
   [
    "tty-functions/coordination",
    "Tiến trình nào được đọc?"
   ]
  ]
 },
 "dataManagement": {
  "concept": "TTY quản lý hai chiều dữ liệu: ký tự bạn gõ đi vào chương trình và nội dung chương trình ghi đi ra màn hình.",
  "purpose": "Khi nhập theo dòng, bạn có thể nhìn thấy và sửa phần đang gõ trước khi chương trình nhận dữ liệu.",
  "example": "Chạy cat, gõ hi rồi nhấn Enter. Bạn thấy hi hai lần: lần đầu do TTY hiện lại phím gõ, lần sau do cat in dữ liệu vừa đọc.",
  "operation": "Ở chế độ nhập dòng, TTY giữ ký tự trong bộ đệm cho đến khi chốt. cat gọi read() để lấy dữ liệu, rồi gọi write() để ghi lại ra terminal.",
  "terms": [
   [
    "Echo",
    "TTY hiện lại ký tự lúc bạn gõ, ngay cả khi chương trình chưa đọc được ký tự đó."
   ],
   [
    "Bộ đệm",
    "Vùng nhớ tạm giữ dữ liệu trong lúc chờ xử lý."
   ],
   [
    "Chốt",
    "Đánh dấu dữ liệu đã sẵn sàng cho read()."
   ]
  ],
  "source": "Trong console.c, consoleintr() gọi consputc() để hiện ký tự. Lần in của cat đi qua consolewrite(), theo một đường khác.",
  "relations": [
   [
    "tty-functions/ttyIO",
    "Đọc và ghi đi theo hai đường nào?"
   ],
   [
    "tty-functions/lineRules",
    "Khi nào dòng được chốt?"
   ],
   [
    "tty/echo",
    "Vì sao ký tự hiện ngay?"
   ]
  ],
  "refs": "console.c:353-371 console.c:169-196 console.c:87-106 uart.c:148-154 user/cat.c:7-31 console.c:25-36"
 },
 "ttyIO": {
  "concept": "Đầu vào là dữ liệu chương trình đọc từ terminal. Đầu ra là dữ liệu chương trình ghi ra terminal.",
  "purpose": "TTY giữ riêng dữ liệu chờ đọc và dữ liệu chờ hiển thị. Nhờ vậy, chương trình vẫn ghi được khi bạn đang xem phiên khác.",
  "example": "Trong ttydemo cooked, gõ a rồi nhấn Enter. Chương trình đọc được 2 byte: chữ a và ký tự xuống dòng, rồi in kết quả.",
  "operation": "Khi nhận phím, TTY giữ dữ liệu trong buf[] để read() lấy phần đã chốt. Khi chương trình ghi, TTY gửi dữ liệu qua UART nếu phiên đang hiện, hoặc giữ trong obuf[] nếu phiên đang ẩn.",
  "terms": [
   [
    "Byte",
    "Đơn vị dữ liệu gồm 8 bit. Chữ a trong ví dụ chiếm một byte."
   ],
   [
    "Chốt",
    "Đánh dấu phần đã nhập mà bên đọc có thể lấy."
   ],
   [
    "UART",
    "Cổng nối tiếp dùng chung để nhận ký tự và gửi dữ liệu ra màn hình."
   ]
  ],
  "source": "Trong console.c, consoleread() chép từng byte cho bên đọc. consolewrite() kiểm tra phiên đang hiện để chọn gửi ngay hay giữ lại.",
  "relations": [
   [
    "tty-functions/lineRules",
    "Điều gì làm dữ liệu được chốt?"
   ],
   [
    "tty-functions/multiTTY",
    "Khi nào phần đã giữ hiện lên?"
   ]
  ]
 },
 "terminalManagement": {
  "concept": "Mỗi terminal ảo là một phiên nhập lệnh riêng. TTY quản lý cả cấu hình của từng phiên lẫn việc chọn phiên nào đang hiện.",
  "purpose": "Bạn có thể đổi phiên mà không làm mất cách nhập hay phần đang soạn ở phiên trước.",
  "example": "Trên tty0, chạy ttydemo raw để xem mã từng phím. Nhấn Ctrl+T sang tty1 và chạy ttydemo cooked: ở đây bạn vẫn sửa được cả dòng trước khi gửi.",
  "operation": "Nhân lưu cấu hình, dữ liệu và nhóm được đọc riêng cho từng phiên. Khi nhận phím, nó tra chỉ số phiên đang hiện rồi áp dụng cấu hình của phiên đó.",
  "terms": [
   [
    "Raw",
    "Chế độ cho đọc ngay từng byte thông thường mà không phải đợi Enter."
   ],
   [
    "Cooked",
    "Chế độ cho phép sửa dòng trước khi chương trình đọc."
   ],
   [
    "cons.active",
    "Chỉ số dùng chung chọn phiên đang hiện: 0 cho tty0, 1 cho tty1."
   ]
  ],
  "source": "Trong console.c, mỗi phiên có một struct tty riêng. consoleioctl() dùng số hiệu phiên để đổi cấu hình, còn consoleintr() dùng cons.active để chọn nơi nhận phím.",
  "relations": [
   [
    "tty-functions/ttyConfig",
    "Đổi cách nhập trong một phiên"
   ],
   [
    "tty-functions/multiTTY",
    "Đổi phiên nhận phím"
   ]
  ],
  "refs": "console.c:38-63 console.c:377-386 console.c:200-227 console.c:289-296 param.h:7 termios.h:7-16"
 },
 "ttyConfig": {
  "concept": "Cấu hình terminal là bộ lựa chọn quyết định có hiện lại phím gõ, cho sửa dòng hay biến phím điều khiển thành tín hiệu.",
  "purpose": "Cùng một terminal có thể dùng để nhập văn bản, ẩn nội dung đang gõ hoặc đọc phím ngay.",
  "example": "Chạy ttydemo noecho, gõ hi rồi nhấn Enter. Bạn không thấy hi khi gõ, nhưng chương trình vẫn báo đã nhận 2 ký tự.",
  "operation": "Chương trình gọi tcgetattr() để xem và tcsetattr() để đổi cấu hình. No-Echo chỉ tắt việc hiện lại phím gõ; tắt chế độ nhập dòng mới cho phép đọc ngay phần đang soạn.",
  "terms": [
   [
    "ECHO",
    "Bật để TTY hiện lại ký tự vừa gõ."
   ],
   [
    "ICANON",
    "Bật để nhân xử lý việc sửa và chốt dòng."
   ],
   [
    "ISIG",
    "Bật để Ctrl+C và Ctrl+Z gửi yêu cầu ngắt hoặc tạm dừng tới nhóm đang giữ terminal."
   ]
  ],
  "source": "Trong termios.h, mỗi lựa chọn là một bit của lflag. Trong consoleioctl(), TCGETS đọc các cờ, còn TCSETS cập nhật chúng.",
  "relations": [
   [
    "user-space/demo",
    "Thử ba chế độ với ttydemo"
   ],
   [
    "tty-functions/lineRules",
    "Các cờ làm thay đổi phím gõ ra sao?"
   ]
  ],
  "refs": "console.c:210-227 termios.h:7-22 user/ulib.c:165-195 user/ttydemo.c:40-50"
 },
 "multiTTY": {
  "concept": "Hai phiên tty0 và tty1 dùng chung một cổng thu phát ký tự. Mỗi phiên có chương trình nhận lệnh và vùng đệm riêng.",
  "purpose": "Bạn có thể để một chương trình chạy ở phiên này và làm việc ở phiên kia mà không trộn đầu ra của chúng.",
  "example": "Nhấn Ctrl+T sang tty1, chạy counter rồi nhấn Ctrl+T về tty0. Bạn chỉ thấy các số đã lưu khi quay lại tty1.",
  "operation": "Ctrl+T đổi nơi nhận phím tiếp theo, còn chương trình vẫn ghi vào phiên đã mở. TTY in phần đang chờ của phiên vừa chọn hoặc vẽ lại dòng hiện tại nếu không có gì chờ.",
  "terms": [
   [
    "Shell",
    "Chương trình đọc và thực hiện lệnh bạn gõ."
   ],
   [
    "cons.active",
    "Chỉ số phiên đang hiển thị và nhận phím mới."
   ],
   [
    "obuf[]",
    "Vùng nhớ giữ tối đa 2.048 byte đầu ra gần nhất khi phiên bị ẩn."
   ]
  ],
  "source": "Trong init.c, startsh() tạo một shell cho mỗi phiên. Trong console.c, consolewrite() giữ đầu ra của phiên ẩn và switchtty() phát lại khi đổi phiên.",
  "relations": [
   [
    "user-space/sh1",
    "Shell thứ hai được tạo thế nào?"
   ],
   [
    "tty/out",
    "Nếu vùng đệm đầu ra đầy thì sao?"
   ]
  ],
  "refs": "console.c:254-276 console.c:289-296 console.c:59-63 user/init.c:15-49 console.c:94-104 console.c:38-57 test-jobctl.py:222-239"
 },
 "coordination": {
  "concept": "Khi chương trình muốn đọc terminal, TTY kiểm tra hai điều: chương trình có quyền đọc không và đã có dữ liệu để đọc chưa.",
  "purpose": "Lệnh chạy nền không lấy mất phím bạn gõ cho lệnh khác. Lệnh có quyền đọc cũng không cần liên tục hỏi xem đã có dữ liệu chưa.",
  "example": "Chạy cat ở tiền cảnh mà chưa gõ gì: cat chờ dữ liệu. Nếu chạy cat & ở nền, cat thường bị tạm dừng ngay khi cố đọc terminal.",
  "operation": "TTY so sánh nhóm của bên đọc với nhóm đang giữ terminal. Nếu được đọc nhưng chưa có dữ liệu, tiến trình có thể ngủ cho đến khi TTY báo có thay đổi.",
  "terms": [
   [
    "Tiến trình",
    "Một lần chạy của chương trình do nhân quản lý."
   ],
   [
    "Nhóm tiền cảnh",
    "Nhóm tiến trình đang được giao quyền đọc terminal."
   ],
   [
    "Nhóm nền",
    "Nhóm không giữ quyền đọc terminal trong phiên đó."
   ]
  ],
  "source": "Trong consoleread(), nhánh kiểm tra quyền đọc nằm trước nhánh chờ dữ liệu. proc.c xử lý việc đánh thức các tiến trình đã đăng ký chờ.",
  "relations": [
   [
    "tty-functions/ttyJobs",
    "Vì sao cat chạy nền bị dừng?"
   ],
   [
    "tty-functions/ttySync",
    "Vì sao cat ở tiền cảnh có thể ngủ?"
   ]
  ]
 },
 "ttyJobs": {
  "concept": "Shell là chương trình nhận lệnh và quản lý từng công việc (job). TTY ghi nhớ nhóm tiến trình nào đang giữ quyền đọc terminal.",
  "purpose": "Khi nhiều lệnh cùng chạy, chỉ nhóm đang giữ terminal được đọc phím gõ. TTY cũng biết phải gửi yêu cầu ngắt hay tạm dừng cho nhóm nào.",
  "example": "Chạy cat & rồi gõ jobs: bạn thấy Stopped (tty input) vì cat ở nền mà cố đọc. Gõ fg để trao lại quyền đọc cho cat và cho nó chạy tiếp.",
  "operation": "Nhóm nền cố đọc thường nhận tín hiệu tạm dừng SIGTTIN. Khi bật xử lý tín hiệu, Ctrl+C yêu cầu ngắt nhóm tiền cảnh (SIGINT), Ctrl+Z yêu cầu tạm dừng nhóm đó (SIGTSTP).",
  "terms": [
   [
    "Job",
    "Một lệnh hoặc một nhóm lệnh mà shell theo dõi cùng nhau, ví dụ counter | cat."
   ],
   [
    "fgpgid",
    "Mã nhóm đang giữ quyền đọc terminal, còn gọi là nhóm tiền cảnh."
   ],
   [
    "Tín hiệu",
    "Thông báo gửi tới tiến trình để yêu cầu thực hiện một hành động, như dừng hoặc chạy tiếp."
   ]
  ],
  "source": "Trong console.c, consoleread() kiểm tra nhóm đọc, còn consoleintr() xử lý phím điều khiển. Trong sh.c, fgjob() trao quyền đọc trước khi gửi tín hiệu chạy tiếp SIGCONT.",
  "relations": [
   [
    "user-space/jobs",
    "Shell theo dõi và tiếp tục job ra sao?"
   ],
   [
    "kien-truc/process",
    "Nhân đổi trạng thái tiến trình thế nào?"
   ]
  ],
  "refs": "console.c:132-145 console.c:304-315 console.c:229-243 proc.c:727-745 user/sh.c:290-320 signal.h:6-16 test-jobctl.py:145-158"
 },
 "ttySync": {
  "concept": "Đồng bộ là cách phối hợp lúc một bên ghi phím vừa nhận vào bộ đệm và bên kia đọc dữ liệu từ chính bộ đệm đó.",
  "purpose": "Khóa ngăn hai bên sửa bộ đệm cùng lúc. Khi chưa có dữ liệu, cơ chế chờ và đánh thức giúp chương trình nhường CPU mà không bỏ lỡ thông báo.",
  "example": "Trong ttydemo cooked, gõ a rồi dừng lại. Chữ a đã hiện nhưng bên đọc vẫn có thể đang ngủ; nhấn Enter mới làm dòng này sẵn sàng để đọc.",
  "operation": "Bên đọc lấy khóa để kiểm tra dữ liệu, đăng ký chờ trước khi thả khóa rồi mới ngủ. Khi chốt dòng, TTY báo cho bên đọc; lúc được chạy lại, bên đọc lấy khóa và kiểm tra dữ liệu lần nữa.",
  "terms": [
   [
    "Spinlock / cons.lock",
    "Khóa mà CPU đợi trong vòng lặp nếu đang có bên khác giữ. cons.lock dùng kiểu khóa này để bảo vệ trạng thái console trong lúc đọc, ghi hoặc nhận ngắt."
   ],
   [
    "Ngủ",
    "Tiến trình tạm nhường bộ xử lý trong lúc đợi một sự kiện."
   ],
   [
    "RUNNABLE",
    "Tiến trình đã sẵn sàng chạy nhưng vẫn phải chờ nhân chọn."
   ]
  ],
  "source": "Trong console.c, acquire() và release() lấy và thả cons.lock để bảo vệ trạng thái terminal. sleep_prepare() và wakeup() dùng cùng địa chỉ &t->r làm điểm hẹn; nếu thông báo đến sớm, sleep() trong proc.c không cho tiến trình ngủ nữa.",
  "relations": [
   [
    "tty/lock",
    "Khóa bảo vệ phần dữ liệu nào?"
   ],
   [
    "tty/input",
    "Vì sao đã gõ a mà chưa đọc được?"
   ],
   [
    "kien-truc/process",
    "Khi nào tiến trình được chạy lại?"
   ]
  ],
  "refs": "console.c:147-167 console.c:362-369 console.c:317-325 proc.c:645-666 proc.c:632-642 kernel/tty/console.c:285-303 kernel/lock/spinlock.c:19-48"
 }
}
