import {assess, checkExposure, generate} from './checker.mjs'

const byId = id => document.getElementById(id)
const password = byId('password')
const size = byId('size')
const lookup = byId('lookup')
const labels = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong']
const initialAdvice = byId('advice').textContent
let pending
let revision = 0

function mask() {
  password.type = 'password'
  byId('reveal').textContent = 'Show'
}

function refresh() {
  revision++
  pending?.abort()
  pending = null
  byId('message').textContent = ''
  byId('exposure').textContent = ''
  const value = password.value
  lookup.disabled = !value
  byId('copy').disabled = !value
  const result = assess(value, window.zxcvbn)
  byId('length').textContent = result.size + (result.size === 1 ? ' character' : ' characters')
  byId('rating').textContent = result.size ? labels[result.score] ?? 'Unscored' : 'Waiting for input'
  byId('advice').textContent = result.size ? result.advice : initialAdvice
  const meter = byId('meter')
  meter.dataset.level = result.score
  Array.from(meter.children).forEach((bar, index) => {
    bar.classList.toggle('active', result.score !== null && index <= result.score)
  })
}

password.addEventListener('input', refresh)
byId('reveal').onclick = () => {
  if (password.type === 'text') return mask()
  password.type = 'text'
  byId('reveal').textContent = 'Hide'
}
function clearValue() {
  password.value = ''
  mask()
  refresh()
}
byId('clear').onclick = () => {
  clearValue()
  password.focus()
}
window.addEventListener('pagehide', clearValue)
size.oninput = () => { byId('count').value = size.value }
byId('generate').onclick = () => {
  mask()
  password.value = generate(size.valueAsNumber, byId('symbols').checked)
  refresh()
  byId('message').textContent = 'New password generated.'
}
byId('copy').onclick = async () => {
  const current = revision
  try {
    await navigator.clipboard.writeText(password.value)
    if (current === revision) byId('message').textContent = 'Copied to clipboard.'
  } catch {
    if (current === revision) byId('message').textContent = 'Clipboard unavailable. Select the password to copy it.'
  }
}
lookup.onclick = async () => {
  const request = new AbortController()
  pending = request
  lookup.disabled = true
  const status = byId('exposure')
  status.textContent = 'Checking breach records…'
  const timer = setTimeout(() => request.abort(), 9000)
  try {
    const count = await checkExposure(password.value, request.signal)
    if (pending !== request) return
    status.textContent = count
      ? 'Found in breach data (' + count.toLocaleString() + ' occurrences). Replace it wherever it is used.'
      : 'No match in this dataset. Other breaches may still exist.'
  } catch {
    if (pending === request) status.textContent = 'Check unavailable. Exposure is unknown. Try again.'
  } finally {
    clearTimeout(timer)
    if (pending === request) {
      pending = null
      lookup.disabled = false
    }
  }
}
window.addEventListener('load', refresh)
