function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  Object.entries(props || {}).forEach(([k, v]) => {
    if (k === 'class') el.className = v
    else if (k === 'for') el.htmlFor = v
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v)
    else el.setAttribute(k, v)
  })
  children.flat().forEach(ch => {
    if (ch == null) return
    if (typeof ch === 'string') el.appendChild(document.createTextNode(ch))
    else el.appendChild(ch)
  })
  return el
}

async function getActiveTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  return tab?.id
}

async function sendToActive(message) {
  const tabId = await getActiveTabId()
  if (!tabId) throw new Error('No active tab')
  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(tabId, message, (res) => {
        const err = chrome.runtime.lastError
        if (err) {
          resolve({ ok: false, error: err.message })
          return
        }
        resolve(res)
      })
    } catch (e) {
      resolve({ ok: false, error: String(e) })
    }
  })
}

function render() {
  const root = document.getElementById('app')
  root.innerHTML = ''

  const statusSpan = h('span', { id: 'status', class: 'status' }, 'Loading...')
  const help = h('div', { class: 'help' })
  const checkbox = h('input', { type: 'checkbox', id: 'toggle' })
  const label = h('label', { for: 'toggle' }, 'Enable Crypto Table Sorter')

  const row = h('div', { class: 'row' }, checkbox, label)
  const container = h('div', { class: 'container' }, row, h('div', {}, statusSpan), help)
  root.appendChild(container)

  const setUI = ({ active = false, canRun = false, error = null } = {}) => {
    checkbox.checked = !!active
    if (!canRun) {
      checkbox.disabled = true
      statusSpan.textContent = 'Unavailable on this page.'
      help.textContent = 'Open the site that has #gracePeriodContent to enable sorting.'
    } else {
      checkbox.disabled = false
      statusSpan.textContent = active ? 'Enabled' : 'Disabled'
      help.textContent = ''
    }
    if (error) {
      statusSpan.textContent = `Error: ${error}`
    }
  }

  // Initialize state
  sendToActive({ action: 'sorter:get' }).then((res) => {
    if (!res || res.ok === false) {
      setUI({ active: false, canRun: false, error: res?.error || 'Content script not available' })
    } else {
      setUI(res)
    }
  })

  checkbox.addEventListener('change', async () => {
    const enabled = checkbox.checked
    checkbox.disabled = true
    statusSpan.textContent = enabled ? 'Enabling…' : 'Disabling…'
    const res = await sendToActive({ action: 'sorter:set', enabled })
    if (!res || res.ok === false) {
      setUI({ active: !enabled, canRun: false, error: res?.error || 'Failed to set' })
    } else {
      setUI(res)
    }
  })
}

function injectStyles() {
  const css = `
    body { margin: 10px; font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans,sans-serif; font-size: 13px; }
    .container { display: grid; gap: 8px; min-width: 260px; }
    .row { display: flex; align-items: center; gap: 8px; }
    .status { color: #666; }
    input[type="checkbox"] { width: 16px; height: 16px; }
    label { user-select: none; }
    .help { color: #999; font-size: 12px; }
  `
  const style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)
}

window.addEventListener('DOMContentLoaded', () => {
  injectStyles()
  render()
})
