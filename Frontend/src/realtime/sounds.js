// Notification chime, incoming-call ringtone and outgoing ring-back, synthesised with the Web Audio API
// (no audio files to ship). Browsers only allow sound after a user gesture, so the first tap/click unlocks it.
let ctx = null
const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null

/** Creates / resumes the audio engine. Resolves once it is really running (resume() is asynchronous). */
export const unlockAudio = () => {
  if (!AC) return Promise.resolve(false)
  if (!ctx) ctx = new AC()
  if (ctx.state === 'running') return Promise.resolve(true)
  return ctx.resume().then(() => ctx.state === 'running').catch(() => false)
}

/** True once the browser lets this page make sound. */
export const audioReady = () => ctx?.state === 'running'

// Browsers keep sound blocked until a tap/click/key: keep listening until the engine is truly running.
export const installAudioUnlock = () => {
  const events = ['pointerdown', 'click', 'keydown', 'touchstart', 'touchend']
  const handler = async () => { if (await unlockAudio()) events.forEach((e) => window.removeEventListener(e, handler)) }
  events.forEach((e) => window.addEventListener(e, handler, { passive: true }))
  document.addEventListener('visibilitychange', () => { if (!document.hidden) unlockAudio() })
}

const tone = (freq, at, dur, vol = 0.18, type = 'sine') => {
  if (!ctx || ctx.state !== 'running') return
  const t0 = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

/** Short two-note "ding" for in-app notifications. */
export const playNotification = () => {
  unlockAudio().then((ok) => {
    if (!ok) return
    tone(880, 0, 0.2, 0.3)
    tone(1318.5, 0.16, 0.4, 0.3)
  })
  navigator.vibrate?.(120)
}

/** Soft "pop" for a chat message that arrives while the chat is open (louder tone for the sender's own: 'sent'). */
export const playMessage = (kind = 'in') => {
  unlockAudio().then((ok) => {
    if (!ok) return
    if (kind === 'sent') { tone(660, 0, 0.1, 0.12); return }
    tone(1046.5, 0, 0.12, 0.28)
    tone(1568, 0.1, 0.22, 0.28)
  })
}

let ringTimer = null
const loop = (pattern, every) => {
  stopLoop()
  const id = setInterval(pattern, every)
  ringTimer = id
  unlockAudio().then(() => { if (ringTimer === id) pattern() }) // first ring once the engine is awake
}
const stopLoop = () => { clearInterval(ringTimer); ringTimer = null }

/** Incoming call: a double trill every 2.4 s, plus vibration on phones. Returns a stop function. */
export const startRingtone = () => {
  const trill = () => {
    ;[0, 0.22, 0.44, 0.66].forEach((t, i) => tone(i % 2 ? 784 : 659.25, t, 0.2, 0.22, 'triangle'))
    ;[1.1, 1.32, 1.54, 1.76].forEach((t, i) => tone(i % 2 ? 784 : 659.25, t, 0.2, 0.22, 'triangle'))
    navigator.vibrate?.([300, 150, 300])
  }
  loop(trill, 2800)
  return stopRingtone
}
export const stopRingtone = () => { stopLoop(); navigator.vibrate?.(0) }

/** Outgoing call while waiting for the other person: soft beep-beep every 3 s. */
export const startRingback = () => {
  loop(() => { tone(440, 0, 0.9, 0.1); tone(480, 0, 0.9, 0.1) }, 3000)
  return stopRingtone
}
