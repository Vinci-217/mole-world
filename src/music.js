// Confirmed recording for map 362 in one archived web edition. No substitute
// score and no import dialog: the hosted preview uses the owner's existing
// same-origin recording, and an offline artifact can pin the same exact bytes.
const digest = 'c1bd59defb6d5b507408f0126dab3ef8d281403992231c254e97167a17b9acd9'
const owner = 'https://vinci-217.github.io'
const audioPath = '/mole-world/assets/handmade/audio/BGM_131.mp3'
const embedded = '__MEADOW_AUDIO_131_PRIVATE__'

async function recording(retry) {
  let bytes
  if (embedded.startsWith('data:audio/mpeg;base64,')) {
    const data = atob(embedded.slice(embedded.indexOf(',') + 1))
    bytes = Uint8Array.from(data, c => c.charCodeAt(0)).buffer
  } else {
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), 18000)
    try {
      const res = await fetch(audioPath, {
        mode: 'same-origin', credentials: 'omit', redirect: 'error',
        cache: retry ? 'reload' : 'default', signal: abort.signal
      })
      if (!res.ok) throw Error('Recording not available')
      bytes = await res.arrayBuffer()
    } finally { clearTimeout(timer) }
  }
  if (bytes.byteLength !== 480887) throw Error('Incomplete recording')
  if (globalThis.crypto?.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    const value = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('')
    if (value !== digest) throw Error('Recording mismatch')
  } else if (!embedded.startsWith('data:')) throw Error('Hash check unavailable')
  return bytes
}

export function init(env) {
  const button = document.getElementById('music')
  const hosted = location.origin === owner && (location.pathname.startsWith('/mole-world/previews/mole-stone-light/') || location.pathname.startsWith('/mole-world/previews/mole-bloom/') || location.pathname.startsWith('/mole-world/previews/mole-painted/') || location.pathname.startsWith('/mole-world/previews/mole-firefly/') || location.pathname.startsWith('/mole-world/previews/mole-manor/') || location.pathname.startsWith('/mole-world/previews/mole-meadow-atelier/') || location.pathname === '/mole-world/' || location.pathname === '/mole-world/index.html')
  if (!button) return
  if (!hosted && !embedded.startsWith('data:')) {
    button.hidden = true
    button.style.display = 'none'
    return
  }
  const label = button.querySelector('span')
  const title = '神秘花海 · 页游存档 BGM_131'
  let ctx, buffer, voice, load, raw, pos = 0, epoch = 0
  let wanted = false, intent = 0, manual = false, retry = false
  const state = (id, text, action) => {
    const active = id === 'playing'
    if (label) label.textContent = text
    button.dataset.playback = id
    button.dataset.track = 'BGM_131'
    button.classList.toggle('on', active)
    button.setAttribute('aria-pressed', String(active))
    button.setAttribute('aria-label', action + title)
    button.title = action + title + '（M）'
  }
  const idle = () => state('paused', '原曲', '播放')
  function preload() {
    raw = recording(retry)
    // Preload failures stay quiet until the visitor enters or presses play.
    raw.catch(() => {})
  }
  function prepare() {
    if (!load) {
      if (!raw) preload()
      load = raw.then(data => ctx.decodeAudioData(data)).then(buf => {
        if (Math.abs(buf.duration - 60.10775) > .18 || buf.numberOfChannels !== 2)
          throw Error('Unexpected recording format')
        raw = null
        return buffer = buf
      }).catch(error => {
        raw = null; load = null; retry = true
        throw error
      })
    }
    return load
  }
  function pause() {
    ++intent
    wanted = false
    const old = voice
    if (old) {
      const now = ctx.currentTime
      pos = Math.max(0, now - epoch) % buffer.duration
      old.gain.gain.cancelScheduledValues(now)
      old.gain.gain.setValueAtTime(old.gain.gain.value, now)
      old.gain.gain.linearRampToValueAtTime(0, now + .05)
      old.src.stop(now + .055)
      voice = null
    }
    idle()
  }
  async function play() {
    if (voice) return
    const mark = ++intent
    wanted = true
    state('loading', '载入', '取消播放')
    try {
      // Resume inside the initiating gesture, never after a download or decode.
      const Context = window.AudioContext || window.webkitAudioContext
      ctx ??= new Context({ latencyHint: 'playback' })
      const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume()
      // Touch browsers may wait for the touchend rather than pointerdown.
      setTimeout(() => {
        if (mark === intent && !voice && ctx.state !== 'running') {
          state('blocked', '播放', '播放')
        }
      }, 700)
      const [song] = await Promise.all([prepare(), resumed])
      if (mark !== intent || !wanted) return
      const gain = ctx.createGain(), src = ctx.createBufferSource()
      src.buffer = song
      src.loop = true
      src.connect(gain)
      gain.connect(ctx.destination)
      const now = ctx.currentTime
      gain.gain.setValueAtTime(.0001, now)
      gain.gain.linearRampToValueAtTime(.72, now + .16)
      src.onended = () => { src.disconnect(); gain.disconnect() }
      src.start(now, pos)
      epoch = now - pos
      voice = {src, gain}
      state('playing', '暂停', '暂停')
    } catch (e) {
      if (mark !== intent) return
      wanted = false
      state('error', '重试', '重试播放')
      env.toast?.(e?.name === 'NotAllowedError' ? '点一下音符，播放花海原曲' : '花海原曲暂时无法播放，点音符重试')
    }
  }
  const toggle = () => {
    manual = true
    if (wanted && button.dataset.playback !== 'blocked') pause()
    else play()
  }
  button.addEventListener('click', toggle)
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        e.key.toLowerCase() !== 'm' || e.target?.closest?.('input,textarea,select,[contenteditable]')) return
    e.preventDefault()
    toggle()
  })
  const wake = e => {
    if (wanted && ctx && ctx.state !== 'running' && !button.contains(e.target))
      ctx.resume().catch(() => {})
  }
  window.addEventListener('touchend', wake, {passive:true})
  window.addEventListener('click', wake)
  idle()
  preload()
  env.enter?.then(() => { if (!manual) play() })
}
