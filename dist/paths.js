// Kernel subsystem folders at the cited revision. Files not listed here sit directly in kernel/.
export const kernelDirs={
 arch:['memlayout.h','riscv.h'],
 boot:['entry.S','kernel.ld','main.c','start.c'],
 drivers:['plic.c','uart.c','virtio.h','virtio_disk.c'],
 fs:['bio.c','buf.h','fcntl.h','file.c','file.h','fs.c','fs.h','log.c','pipe.c','stat.h','sysfile.c'],
 lib:['printk.c','string.c'],
 lock:['sleeplock.c','sleeplock.h','spinlock.c','spinlock.h'],
 mm:['kalloc.c','vm.c','vm.h'],
 proc:['elf.h','exec.c','proc.c','proc.h','signal.h','swtch.S','sysproc.c','wait.h'],
 trap:['kernelvec.S','syscall.c','syscall.h','trampoline.S','trap.c'],
 tty:['console.c','termios.h']
}
const dirOf=Object.fromEntries(Object.entries(kernelDirs).flatMap(([d,files])=>files.map(f=>[f,d])))
// 'console.c' and 'kernel/console.c' both become 'kernel/tty/console.c'.
// Paths with a folder, Makefile, README and the .md/.py files at the root are unchanged.
export function repoPath(p){
  const name=p.startsWith('kernel/')&&p.split('/').length===2?p.slice(7):p
  if(name.includes('/')||!name.includes('.')||/\.(md|py)$/.test(name))return name
  return 'kernel/'+(dirOf[name]?dirOf[name]+'/':'')+name
}
