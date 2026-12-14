// Apply the saved choice before first paint, even when the switch is still loading.
(() => {
  const key = 'hust.tty.theme'
  const root = document.documentElement
  const color = document.querySelector('meta[name="theme-color"]')
  let button
  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light'
    color.content = dark ? '#0b0d14' : '#f5f7fc'
    if (button) {
      button.setAttribute('aria-checked', String(dark))
      button.title = dark ? 'Chuyển sang Light' : 'Chuyển sang Dark'
    }
  }
  let dark = false
  try { dark = localStorage.getItem(key) === 'dark' } catch {}
  apply(dark)
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue === 'dark')
  })
  document.addEventListener('DOMContentLoaded', () => {
    button = document.getElementById('theme')
    apply(root.dataset.theme === 'dark')
    button.onclick = () => {
      apply(root.dataset.theme !== 'dark')
      try { localStorage.setItem(key, root.dataset.theme) } catch {}
    }
  })
})()
