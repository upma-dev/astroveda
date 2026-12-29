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

// one soft note into `out`: `attack` is how slowly it swells
const note = (out, freq, at, dur, vol, attack = 0.01, type = 'sine') => {
  const t0 = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(out)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}
const hindiVoice = () => window.speechSynthesis?.getVoices().find((v) => /^hi\b|^hi[-_]/i.test(v.lang))

/** The rings the admin can choose for the daily and auto messages (the server has the same list in dailyMessage.config.js). */
export const RINGS = [['bhakti', '🙏 Bhakti: temple bells, tanpura and flute'], ['bell', '🔔 Temple bells'], ['flute', '🎶 Flute'], ['chime', '✨ The usual ding'], ['custom', '🎵 My own recording'], ['none', '🔇 No sound']]

// a bell is a few tones that do not quite fit together, the high ones dying first
const bells = (out, times) => { for (const at of times) [[1, 0.2, 2.8], [2.01, 0.12, 2], [2.76, 0.08, 1.4], [5.4, 0.04, 0.7]].forEach(([k, vol, dur]) => note(out, 622 * k, at, dur, vol)) }
const tanpura = (out) => { for (let at = 0.4; at < 8.5; at += 2) [196, 261.6, 261.6, 130.8].forEach((f, i) => note(out, f, at + i * 0.5, 2.2, 0.07, 0.03, 'triangle')) }
const flute = (out, from) => [[523.3, 0, 1.1], [587.3, 1.1, 0.4], [659.3, 1.5, 0.5], [698.5, 2, 0.4], [659.3, 2.4, 0.4], [587.3, 2.8, 0.8], [523.3, 3.6, 1.1], [659.3, 4.7, 0.4], [587.3, 5.1, 0.4], [523.3, 5.5, 1.5]].forEach(([f, at, dur]) => { note(out, f, from + at, dur + 0.15, 0.12, 0.09); note(out, f * 2, from + at, dur, 0.025, 0.09) })

/**
 * Plays the ring of a message once: a name from RINGS or the address of a recording. `words` are spoken over it by the phone's
 * own Hindi voice, where it has one. Waits for the first tap when the browser keeps sound off. Returns a stop function.
 */
export const playRing = (ring, words = '') => {
  if (!ring || ring === 'none') return () => {}
  if (ring === 'chime') { playNotification(); return () => {} }
  let out = null
  let audio = null
  let timer = null
  let stopped = false
  const stop = () => {
    stopped = true
    clearTimeout(timer)
    audio?.pause()
    out?.disconnect()
    if (words) window.speechSynthesis?.cancel()
  }
  hindiVoice() // the list of voices is only loaded once somebody asks for it
  unlockAudio().then((ok) => {
    if (!ok || stopped) return
    if (/^(\/|https?:)/.test(ring)) {
      audio = new Audio(ring)
      audio.play().catch(() => { if (!stopped) playNotification() }) // the recording is gone or cannot be played
      timer = setTimeout(stop, 30_000)
      return
    }
    out = ctx.createGain()
    out.connect(ctx.destination)
    if (ring === 'bell') bells(out, [0, 1.1, 2.2])
    else if (ring === 'flute') flute(out, 0)
    else { bells(out, [0, 1.1, 8.6]); tanpura(out); flute(out, 2) }
    if (words) timer = setTimeout(() => {
      const voice = hindiVoice()
      if (!voice) return
      const say = new SpeechSynthesisUtterance(words)
      Object.assign(say, { voice, lang: voice.lang, rate: 0.7, pitch: 0.9 })
      window.speechSynthesis.speak(say)
    }, 2200)
  })
  navigator.vibrate?.(120)
  return stop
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
