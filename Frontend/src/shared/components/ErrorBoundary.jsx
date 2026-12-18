import { Component } from 'react'

const KEY = 'as_auto_reload'

/** A page that crashes (or whose code cannot be downloaded) reloads by itself once. If it crashes again soon, it asks. */
export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) {
    console.error(error)
    try {
      // at most once a minute, so a page that is really broken does not reload for ever
      if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) > 60_000) {
        sessionStorage.setItem(KEY, String(Date.now()))
        window.location.reload()
      }
    } catch { /* private mode: the button below is enough */ }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-amber-50 p-6 text-center">
        <p className="text-lg font-semibold text-slate-900">Something went wrong</p>
        <p className="text-sm text-slate-600">Please refresh the page.</p>
        <button onClick={() => window.location.reload()} className="rounded-xl bg-amber-500 px-6 py-2.5 font-semibold text-white">Refresh</button>
      </div>
    )
  }
}
