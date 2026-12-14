// Restore the preference before the browser paints the page.
(() => {
  const key = 'hust.tty.theme'
  const root = document.documentElement
  const color = document.querySelector('meta[name="theme-color"]')
  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light'
    color.content = dark ? '#0b0d14' : '#f5f7fc'
  }
  try { apply(localStorage.getItem(key) === 'dark') } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme')
    function updateButton() {
      const dark = root.dataset.theme === 'dark'
      button.setAttribute('aria-pressed', dark)
      button.title = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
    }
    updateButton()
    button.onclick = () => {
      apply(root.dataset.theme !== 'dark')
      updateButton()
      try { localStorage.setItem(key, root.dataset.theme) } catch {}
    }
  })
})()
