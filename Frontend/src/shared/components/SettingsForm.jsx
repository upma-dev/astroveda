import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button } from './ui'
import FormField, { toFormValues, toPayload } from './FormField'

/** Loads a settings document by key, edits it with the shared field renderer, saves with PUT. */
export default function SettingsForm({ settingKey, fields, defaults = {}, note }) {
  const [values, setValues] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let alive = true
    adminAPI
      .getSetting(settingKey)
      .then((d) => alive && setValues(toFormValues(fields, d || {}, defaults)))
      .catch((e) => alive && setError(apiError(e, 'Failed to load settings')))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingKey])

  if (error) return <p className="text-sm text-rose-600">{error}</p>
  if (!values) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const save = async () => {
    const { error: err, payload } = toPayload(fields, values)
    if (err) return toast.error(err)
    setSaving(true)
    try {
      await adminAPI.putSetting(settingKey, payload)
      toast.success('Settings saved')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl">
      {note && <p className="mb-4 text-sm text-slate-500">{note}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <FormField key={f.name} field={f} value={values[f.name]} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />
        ))}
      </div>
      <div className="mt-6"><Button variant="gold" loading={saving} onClick={save}>Save changes</Button></div>
    </div>
  )
}
