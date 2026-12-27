import assert from 'node:assert/strict'
import test from 'node:test'
import { printUrl } from '../src/printUrl.ts'

test('Печать сохраняет домен и адрес раздела', () => {
  const chapter = 'https://math-course.example.org/console/?lang=ru#/l5/lab'
  assert.equal(printUrl(new URL(chapter)), chapter)
  assert.equal(printUrl(new URL('http://пример.рф/#/map')), 'http://xn--e1afmkfd.xn--p1ai/#/map')
  assert.equal(printUrl(new URL('https://user:pass@example.org/')), 'https://example.org/')
})

test('Печать скрывает localhost и локальные пути', () => {
  for (const href of [
    'http://localhost:5174/#/l5',
    'https://dev.LOCALHOST.:8080/',
    'http://workstation/',
    'https://dev..example.org/',
    'file:///C:/course/index.html#/map',
    'file://server.example.org/share/index.html',
  ]) {
    assert.equal(printUrl(new URL(href)), '', href)
  }
})

test('Печать скрывает IPv4 и IPv6 с портом и без него', () => {
  for (const href of [
    'http://127.0.0.1:5174/#/l5/lab',
    'http://192.168.1.2:3000/',
    'https://203.0.113.8/',
    'http://[::1]:5174/',
    'https://[2001:db8::1]/',
  ]) {
    assert.equal(printUrl(new URL(href)), '', href)
  }
})
