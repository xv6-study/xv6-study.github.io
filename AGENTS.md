# TTY Lab HUST

## Repo và môi trường

- Repo chính thức của web là [xv6-study/xv6-study.github.io](https://github.com/xv6-study/xv6-study.github.io). Nhánh triển khai là `main`. Web live tại [xv6-study.github.io](https://xv6-study.github.io/).
- Chạy lệnh từ thư mục chứa file này. Đầu phiên, kiểm tra `git rev-parse --show-toplevel`, `git status -sb` và `git remote -v`. Khi đang ở `main` và an toàn để cập nhật, chạy `git pull --ff-only origin main`. Giữ nguyên thay đổi đang làm dở. Không dùng `git worktree`.
- Nếu Git trỏ tới repo cha hoặc thiếu lịch sử Git, clone repo chính thức vào thư mục riêng rồi đối chiếu các thay đổi cần chuyển. Không đổi remote hay push từ repo cha.
- Dùng Node.js 22 (`.nvmrc`) và Chrome hoặc Chromium. Nếu cần, đặt `CHROME_PATH` trỏ tới trình duyệt. Chạy `npm ci` sau khi clone hoặc khi lockfile thay đổi.
- `dist/` chứa mã nguồn tĩnh viết tay. Sửa trực tiếp tại đây, giữ phông chữ và giấy phép. Không xóa thư mục này khi dọn file build. Xem lệnh chạy thử trong [README.md](README.md).
- Khi viết nội dung tiếng Việt, giữ tên kỹ thuật bằng tiếng Anh như `Input Buffer`, `Registers` và `MMIO`. Giữ Registers và MMIO thành hai mục riêng.

## Khi người dùng yêu cầu push hoặc cập nhật web live

1. Chỉ commit hoặc xuất bản khi người dùng yêu cầu. Kiểm tra `git remote get-url --push --all origin` có đúng một đích là `git@github.com:xv6-study/xv6-study.github.io.git` hoặc `https://github.com/xv6-study/xv6-study.github.io.git`. Nếu sai, dừng push và báo rõ. Không lưu token vào repo.
2. Chạy `npm test` để kiểm thử logic và giao diện. Xem `git diff --cached` trước khi commit. Repo công khai, chỉ đưa vào các file thuộc thay đổi được yêu cầu.
3. Đảm bảo các commit cần xuất bản đã nằm trên `main`. Kiểm tra `git log --oneline origin/main..main`, sau đó chạy `git push origin main`. Không force push.
4. [Workflow Publish TTY Lab](.github/workflows/pages.yml) tự kiểm thử và đưa riêng `dist/` lên GitHub Pages. Theo dõi đúng commit trên [GitHub Actions](https://github.com/xv6-study/xv6-study.github.io/actions/workflows/pages.yml). Kiểm tra trang live và chức năng vừa sửa trước khi báo thành công.
