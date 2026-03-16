// Any scripts that need to be preloaded in advance, like ads or analytics

// UV Service Worker

if (/debug/.test(window.location)) {
  console.log('Debug mode enabled')
  var eruda = document.createElement('script')
  eruda.src = 'https://cdn.jsdelivr.net/npm/eruda'
  document.head.append(eruda)

  eruda.onload = () => {
    eruda.init()
  }
}

const swAllowedHostnames = ['localhost', '127.0.0.1']

async function registerSW() {
  console.log('Starting registration...')
  if (location.protocol !== 'https:' && !swAllowedHostnames.includes(location.hostname)) throw new Error('Service workers cannot be registered without https.')

  if (!navigator.serviceWorker) throw new Error("Your browser doesn't support service workers.")

  await navigator.serviceWorker
    .register('sw.js', {
      scope: __uv$config.prefix
    })
    .then(() => {
      console.log('Registered!')
    })
}

registerSW()

// Font Awesome
const fa = document.createElement('link')
fa.href = 'https://cdn.jsdelivr.net/gh/hung1001/font-awesome-pro@4cac1a6/css/all.css'
fa.rel = 'stylesheet'
fa.type = 'text/css'
document.head.appendChild(fa)

// CSS Scripts

const hover = document.createElement('link')
hover.href = 'https://cdn.jsdelivr.net/gh/ianlunn/hover/css/hover-min.css'
hover.rel = 'stylesheet'
document.head.appendChild(hover)

// Google Analytics
var googleAnalytics = document.createElement('script')
googleAnalytics.src = 'https://www.googletagmanager.com/gtag/js?id=G-66ZE075DLD'
googleAnalytics.async = true
document.head.appendChild(googleAnalytics)

window.dataLayer = window.dataLayer || []
function gtag() {
  dataLayer.push(arguments)
}
gtag('js', new Date())

gtag('config', 'G-66ZE075DLD')

function setupVaultUI() {
  const unlockedKey = 'ac-vault-unlocked'
  const viewedAnnouncementKey = 'ac-last-announcement-id'

  const overlay = document.createElement('div')
  overlay.className = 'ac-overlay'

  const vaultModal = document.createElement('div')
  vaultModal.className = 'ac-modal'
  vaultModal.innerHTML = `
    <h2>Vault Access</h2>
    <p>Enter access code</p>
    <input type="text" maxlength="4" id="ac-vault-code" placeholder="Code" />
    <div class="ac-actions">
      <button class="secondary" id="ac-vault-close">Close</button>
      <button id="ac-vault-submit">Unlock</button>
    </div>
    <p id="ac-vault-feedback"></p>
  `

  const adminModal = document.createElement('div')
  adminModal.className = 'ac-modal'
  adminModal.innerHTML = `
    <h2>Global Announcement</h2>
    <p>Send to everyone currently on the site.</p>
    <textarea id="ac-announcement-input" maxlength="300" placeholder="Type announcement here..."></textarea>
    <div class="ac-actions">
      <button class="secondary" id="ac-announcement-close">Close</button>
      <button id="ac-announcement-send">Send</button>
    </div>
    <p id="ac-announcement-feedback"></p>
  `

  const vaultButton = document.createElement('button')
  vaultButton.className = 'ac-float-btn ac-vault-btn'
  vaultButton.type = 'button'
  vaultButton.innerHTML = '<i class="fas fa-vault"></i>'
  vaultButton.title = 'Open Vault'

  const announceButton = document.createElement('button')
  announceButton.className = 'ac-float-btn ac-announce-btn'
  announceButton.type = 'button'
  announceButton.textContent = 'Announce'
  announceButton.title = 'Global Announcement'

  const banner = document.createElement('div')
  banner.className = 'ac-announcement-banner'

  function showModal(modal) {
    overlay.classList.add('open')
    modal.classList.add('open')
  }

  function closeModal(modal) {
    overlay.classList.remove('open')
    modal.classList.remove('open')
  }

  function syncAnnounceButton() {
    const unlocked = localStorage.getItem(unlockedKey) === 'true'
    announceButton.style.display = unlocked ? 'flex' : 'none'
  }

  vaultButton.addEventListener('click', () => {
    const codeInput = vaultModal.querySelector('#ac-vault-code')
    const feedback = vaultModal.querySelector('#ac-vault-feedback')
    codeInput.value = ''
    feedback.textContent = ''
    showModal(vaultModal)
    codeInput.focus()
  })

  vaultModal.querySelector('#ac-vault-close').addEventListener('click', () => closeModal(vaultModal))
  vaultModal.querySelector('#ac-vault-submit').addEventListener('click', () => {
    const codeInput = vaultModal.querySelector('#ac-vault-code')
    const feedback = vaultModal.querySelector('#ac-vault-feedback')

    if (codeInput.value === '0116') {
      localStorage.setItem(unlockedKey, 'true')
      feedback.textContent = 'Access granted.'
      syncAnnounceButton()
      setTimeout(() => closeModal(vaultModal), 400)
    } else {
      feedback.textContent = 'Invalid code.'
    }
  })

  announceButton.addEventListener('click', () => {
    const feedback = adminModal.querySelector('#ac-announcement-feedback')
    feedback.textContent = ''
    showModal(adminModal)
  })

  adminModal.querySelector('#ac-announcement-close').addEventListener('click', () => closeModal(adminModal))
  adminModal.querySelector('#ac-announcement-send').addEventListener('click', async () => {
    const input = adminModal.querySelector('#ac-announcement-input')
    const feedback = adminModal.querySelector('#ac-announcement-feedback')
    const message = input.value.trim()

    if (!message) {
      feedback.textContent = 'Message required.'
      return
    }

    try {
      const response = await fetch('/api/announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message })
      })

      if (!response.ok) {
        throw new Error('Failed to send announcement.')
      }

      input.value = ''
      feedback.textContent = 'Announcement sent.'
      setTimeout(() => closeModal(adminModal), 500)
    } catch (error) {
      feedback.textContent = 'Unable to send. Try again.'
    }
  })

  overlay.addEventListener('click', () => {
    closeModal(vaultModal)
    closeModal(adminModal)
  })

  async function pollAnnouncements() {
    try {
      const response = await fetch('/api/announcement', { cache: 'no-store' })
      if (!response.ok) return

      const data = await response.json()
      if (!data.announcement || !data.announcement.id) return

      const seenId = localStorage.getItem(viewedAnnouncementKey)
      const announcementId = String(data.announcement.id)

      if (seenId !== announcementId) {
        localStorage.setItem(viewedAnnouncementKey, announcementId)
        banner.textContent = data.announcement.message
        banner.classList.add('open')
        setTimeout(() => banner.classList.remove('open'), 6000)
      }
    } catch (error) {
      // ignore polling errors
    }
  }

  document.body.appendChild(overlay)
  document.body.appendChild(vaultModal)
  document.body.appendChild(adminModal)
  document.body.appendChild(vaultButton)
  document.body.appendChild(announceButton)
  document.body.appendChild(banner)

  syncAnnounceButton()
  pollAnnouncements()
  setInterval(pollAnnouncements, 5000)
}

window.addEventListener('DOMContentLoaded', setupVaultUI)
