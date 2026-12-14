(() => {
  const button = document.getElementById('installApp')
  const dialog = document.getElementById('installGuide')
  const install = document.getElementById('installNow')
  const steps = document.getElementById('installSteps')
  const status = document.getElementById('offlineStatus')
  const standalone = matchMedia('(display-mode: standalone)')
  const fullscreen = matchMedia('(display-mode: fullscreen)')
  const toggle = document.getElementById('appFullscreen')
  const message = document.getElementById('screenStatus')
  const root = document.documentElement
  const shortcuts = document.getElementById('shortcuts')
  const tools = document.getElementById('mobileTools')
  const items = document.getElementById('toolItems')
  const actions = items.parentElement
  const mobile = matchMedia('(max-width:815px), (pointer:coarse)')
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/.test(navigator.userAgent)
  let promptEvent

  // Reuse the desktop controls, including their keyboard and install handlers.
  function positionTools() {
    if (!mobile.matches) {
      tools.close()
      shortcuts.close()
    }
    ;(mobile.matches ? tools : actions).append(items)
  }
  positionTools()
  mobile.addEventListener('change', positionTools)
  document.getElementById('openShortcuts').onclick = () => shortcuts.showModal()
  document.getElementById('openTools').onclick = () => tools.showModal()
  for (const sheet of [shortcuts, tools]) {
    sheet.addEventListener('click', event => {
      if (event.target.closest('a')) sheet.close()
      if (event.target !== sheet) return
      const box = sheet.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) sheet.close()
    })
    window.addEventListener('hashchange', () => sheet.close())
  }

  // A fullscreen PWA window has no fullscreenElement. Only a session
  // requested by the page can be closed with exitFullscreen().
  const current = () => document.fullscreenElement || document.webkitFullscreenElement
  const supported = () => !!(
    (document.fullscreenEnabled && root.requestFullscreen && document.exitFullscreen) ||
    (document.webkitFullscreenEnabled && root.webkitRequestFullscreen && document.webkitExitFullscreen)
  )
  let installed = false
  let compact = false
  function updateDisplay() {
    const active = current() === root
    const windowFull = fullscreen.matches && !active
    button.hidden = installed || standalone.matches || navigator.standalone === true || fullscreen.matches || active
    const toolbarOnly = compact || (!active && (windowFull || !supported()))
    toggle.hidden = false
    toggle.dataset.mode = toolbarOnly ? 'toolbar' : active ? 'exit' : 'enter'
    toggle.title = toolbarOnly
      ? (compact ? 'Hiện thanh công cụ' : 'Thu gọn thanh công cụ')
      : (active ? 'Thoát toàn màn hình' : 'Toàn màn hình')
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-pressed', String(active || compact))
    root.classList.toggle('compactToolbar',compact)
  }
  toggle.onclick = async () => {
    message.textContent = ''
    try {
      if (toggle.dataset.mode === 'toolbar') {
        compact = !compact
      } else if (current() === root) {
        if (document.exitFullscreen) await document.exitFullscreen()
        else await document.webkitExitFullscreen()
      } else if (document.fullscreenEnabled && root.requestFullscreen) {
        await root.requestFullscreen({navigationUI:'hide'})
      } else {
        await root.webkitRequestFullscreen()
      }
    } catch {
      if (current() === root) {
        message.textContent = 'Hãy dùng thao tác thoát toàn màn hình của thiết bị.'
      } else {
        compact = true
        message.textContent = 'Trình duyệt chặn toàn màn hình. Đã thu gọn thanh công cụ.'
      }
    }
    updateDisplay()
  }
  document.addEventListener('fullscreenchange', updateDisplay)
  document.addEventListener('webkitfullscreenchange', updateDisplay)
  standalone.addEventListener('change', updateDisplay)
  fullscreen.addEventListener('change', updateDisplay)
  updateDisplay()

  const instructions = apple ? [
    'Mở trang này trong Safari rồi nhấn Chia sẻ.',
    'Chọn Thêm vào màn hình chính. Bật Mở dưới dạng ứng dụng web nếu có.',
    'Nhấn Thêm rồi mở TTY Lab từ màn hình chính.'
  ] : android ? [
    'Mở trang này trong Chrome rồi nhấn menu ⋮.',
    'Chọn Thêm vào màn hình chính, sau đó chọn Cài đặt ứng dụng nếu có.',
    'Mở TTY Lab từ biểu tượng vừa cài.'
  ] : [
    'Mở trang này bằng Chrome hoặc Edge.',
    'Chọn biểu tượng cài đặt trên thanh địa chỉ hoặc tìm mục Cài đặt trong menu trình duyệt.'
  ]
  for (const text of instructions) {
    const li = document.createElement('li')
    li.textContent = text
    steps.append(li)
  }

  function setPrompt(event) {
    promptEvent = event
    install.hidden = !event
    steps.hidden = !!event
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    setPrompt(event)
  })
  window.addEventListener('appinstalled', () => {
    setPrompt(null)
    installed = true
    updateDisplay()
    dialog.close()
  })
  button.onclick = () => {
    tools.close()
    dialog.showModal()
  }
  install.onclick = async () => {
    const event = promptEvent
    if (!event) return
    setPrompt(null)
    try {
      await event.prompt()
      if ((await event.userChoice).outcome === 'accepted') dialog.close()
    } catch {
      // A declined or unavailable browser prompt leaves the manual steps visible.
    }
  }

  const unavailable = () => { status.textContent = 'Chưa lưu được nội dung ngoại tuyến. Hãy tải lại khi có mạng.' }
  if (!('serviceWorker' in navigator)) {
    status.textContent = 'Trình duyệt này chưa hỗ trợ học ngoại tuyến.'
    return
  }
  navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).then(reg => {
    if (reg.installing && !reg.active) {
      const worker = reg.installing
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !reg.active) unavailable()
      })
    }
    navigator.serviceWorker.ready.then(() => {
      status.textContent = 'Đã sẵn sàng học ngoại tuyến'
    })
    window.addEventListener('online', () => reg.update().catch(() => {}))
  }).catch(unavailable)
})()
