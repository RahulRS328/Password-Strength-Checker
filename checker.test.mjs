import test from 'node:test'
import assert from 'node:assert/strict'
import estimate from './static/vendor/zxcvbn.js'
import {assess, generate, checkExposure} from './static/checker.mjs'

test('scores common patterns below long unrelated phrases', () => {
  const weak = assess('Password123!', estimate)
  assert.ok(weak.score < 3)
  assert.ok(weak.advice.length > 0)
  assert.ok(assess('magnet kiosk orchard inkpot willow', estimate).score > weak.score)
})

test('counts Unicode characters and handles empty or oversized input', () => {
  assert.equal(assess('🔑', estimate).size, 1)
  assert.equal(assess('', estimate).score, null)
  assert.equal(assess('x'.repeat(101), estimate).score, null)
})

test('generator respects length and symbol settings', () => {
  for (const size of [16, 24, 64]) {
    const value = generate(size, true)
    assert.equal(value.length, size)
    assert.match(value, /[^a-z0-9]/i)
    assert.match(generate(size, false), /^[a-z0-9]+$/i)
  }
  assert.throws(() => generate(100, true), RangeError)
})

test('breach lookup sends a prefix only and ignores zero-count padding', async t => {
  const suffix = '1E4C9B93F3F0682250B6CF8331B7EE68FD8'
  let count = 14
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.pwnedpasswords.com/range/5BAA6')
    assert.equal(options.credentials, 'omit')
    assert.equal(options.headers['Add-Padding'], 'true')
    assert.equal(options.body, undefined)
    return new Response(suffix + ':' + count)
  })
  assert.equal(await checkExposure('password'), 14)
  count = 0
  assert.equal(await checkExposure('password'), 0)
})

test('errors and invalid responses never return a clean result', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('invalid'))
  await assert.rejects(checkExposure('sample'))
  mock.mock.mockImplementation(async () => new Response('', {status: 503}))
  await assert.rejects(checkExposure('sample'))
})
