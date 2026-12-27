export function printUrl(url: URL | Location) {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''

  // Браузер уже привёл имя хоста к нижнему регистру и преобразовал IDN в ASCII.
  const labels = url.hostname.replace(/\.$/, '').split('.')
  const suffix = labels.at(-1)!
  if (labels.length < 2 || suffix === 'localhost' || !/[a-z]/.test(suffix)) return ''
  if (!labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return ''

  return url.origin + url.pathname + url.search + url.hash
}
