const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const punctuation = '!@#$%&*+-_=?'

export function generate(length, symbols) {
  if (!Number.isInteger(length) || length < 16 || length > 64) {
    throw new RangeError('Choose a length from 16 to 64.')
  }
  const alphabet = symbols ? letters + punctuation : letters
  // Reject the incomplete top range to give each character equal probability.
  const limit = 256 - (256 % alphabet.length)
  let password = ''
  while (password.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(64))) {
      if (byte >= limit) continue
      password += alphabet[byte % alphabet.length]
      if (password.length === length) break
    }
  }
  if (symbols && ![...password].some(char => punctuation.includes(char))) {
    return generate(length, true)
  }
  return password
}

export function assess(value, estimate) {
  const size = Array.from(value).length
  if (!size) return {score: null, size, advice: 'Try a long, unique passphrase.'}
  if (size > 100) {
    return {score: null, size, advice: 'Local scoring supports up to 100 characters. Your input was kept intact.'}
  }
  const {score, feedback} = estimate(value)
  const advice = [feedback.warning, ...feedback.suggestions].filter(Boolean).join(' ')
  return {score, size, advice: advice || 'Keep this password unique and save it in a password manager.'}
}

export async function checkExposure(value, signal) {
  if (!value) throw new Error('Empty input')
  // SHA-1 is the lookup format required by Pwned Passwords.
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value))
  const hash = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  const response = await fetch('https://api.pwnedpasswords.com/range/' + hash.slice(0, 5), {
    headers: {'Add-Padding': 'true'},
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    redirect: 'error',
    signal
  })
  if (!response.ok) throw new Error('Service unavailable')
  const lines = (await response.text()).trim().split(/\r?\n/)
  let found = 0
  for (const line of lines) {
    if (!/^[A-F0-9]{35}:\d+$/i.test(line)) throw new Error('Invalid response')
    const [suffix, count] = line.split(':')
    if (suffix.toUpperCase() === hash.slice(5)) found = Number(count)
  }
  return found
}
