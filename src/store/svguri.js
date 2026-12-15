// SVG 转成 base64 data URI：小程序真机的 <image> 对 base64 的 SVG 支持最稳
const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function b64(str) {
  const u = []
  for (const ch of str) { // 转成 UTF-8 字节
    const c = ch.codePointAt(0)
    if (c < 0x80) u.push(c)
    else if (c < 0x800) u.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) u.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else u.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  let out = ''
  for (let i = 0; i < u.length; i += 3) {
    const n = (u[i] << 16) | ((u[i + 1] || 0) << 8) | (u[i + 2] || 0)
    out += T[(n >> 18) & 63] + T[(n >> 12) & 63] + (i + 1 < u.length ? T[(n >> 6) & 63] : '=') + (i + 2 < u.length ? T[n & 63] : '=')
  }
  return out
}
export const svgUri = (svg) => 'data:image/svg+xml;base64,' + b64(svg)
