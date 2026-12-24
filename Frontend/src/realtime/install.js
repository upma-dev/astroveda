// "Install app": Android / desktop Chrome hands the page this prompt once, early, so it is kept until someone taps.
// An installed app may play the ring as soon as it opens, without a tap first.
let prompt = null
const listeners = new Set()
const set = (p) => { prompt = p; listeners.forEach((fn) => fn(Boolean(p))) }

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e) })
window.addEventListener('appinstalled', () => set(null))

export const canInstall = () => Boolean(prompt)
export const onInstallChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export const installApp = async () => {
  const p = prompt
  if (!p) return
  set(null) // the browser lets one prompt be used once
  await p.prompt()
}
