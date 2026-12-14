(() => {
  const button = document.getElementById('installApp')
  const dialog = document.getElementById('installGuide')
  const install = document.getElementById('installNow')
  const steps = document.getElementById('installSteps')
  const status = document.getElementById('offlineStatus')
  const standalone = matchMedia('(display-mode: standalone)')
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/.test(navigator.userAgent)
  let promptEvent

  function updateButton() {
    button.hidden = standalone.matches || navigator.standalone === true
  }
  updateButton()
  standalone.addEventListener('change', updateButton)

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
    button.hidden = true
    dialog.close()
  })
  button.onclick = () => dialog.showModal()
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
