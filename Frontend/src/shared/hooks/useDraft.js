import { useEffect, useRef, useState } from 'react'

/**
 * Boxes that are filled one by one but report a single value ('' until they are all right). A half-typed draft stays on
 * screen; a value that comes from elsewhere (a saved person was picked, the form was reset) replaces it.
 * Returns [draft, setDraft, report].
 */
export default function useDraft(value, parse, onChange) {
  const [draft, setDraft] = useState(() => parse(value))
  const last = useRef(value || '')
  useEffect(() => {
    if ((value || '') === last.current) return
    last.current = value || ''
    setDraft(parse(value))
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return [draft, setDraft, (v) => { last.current = v; onChange(v) }]
}
