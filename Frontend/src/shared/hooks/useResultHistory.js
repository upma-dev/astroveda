import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * For a page that shows a form and then its result: the result, and each section opened in it, is a step of its own in the
 * browser history. Back then goes to the section before, then to the form, and not straight out of the page; and coming back
 * from another page shows the same result again. The result travels in the history entry (`{ input, result, depth }`).
 */
export default function useResultHistory() {
  const now = useLocation()
  const navigate = useNavigate()
  // while this page fades out the router already gives the next page's location: keep showing our own
  const kept = useRef(now)
  if (now.pathname === kept.current.pathname) kept.current = now
  const { pathname, search, state } = kept.current
  const params = new URLSearchParams(search)
  const shown = state?.result ? state : null
  const tab = params.get('tab') || ''

  return {
    result: shown?.result || null,
    input: shown?.input || null,
    savedId: params.get('saved') || '',
    tab,
    /** Shows a new result, one step after the form. Nothing happens when the person has already left the page. */
    show: (input, result) => { if (window.location.pathname === pathname) navigate(pathname, { state: { input, result, depth: 0 } }) },
    /** Puts the result of a saved one into the step that asked for it (?saved=id). */
    fill: (input, result) => navigate({ pathname, search }, { replace: true, state: { input, result, depth: 0 } }),
    openSaved: (id) => navigate({ pathname, search: `?saved=${id}` }),
    openTab: (key) => {
      params.set('tab', key)
      navigate({ pathname, search: `?${params}` }, { state: { ...state, depth: (state?.depth || 0) + 1 } })
    },
    /** An empty form again. */
    startNew: () => navigate(pathname),
    /** Leaves the result with all its sections, so Back cannot open it again (it was deleted). */
    leave: () => {
      const steps = (state?.depth || 0) + 1
      if ((window.history.state?.idx || 0) >= steps) navigate(-steps)
      else navigate(pathname, { replace: true })
    },
  }
}
