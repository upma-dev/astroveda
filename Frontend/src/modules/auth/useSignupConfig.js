import { useEffect, useState } from 'react'
import { publicAPI } from '@/services/api'

// Used only if the config cannot be loaded: a single section that asks for the name, so sign-up still works.
const FALLBACK = { steps: [{ key: 'about', title: 'About you', hint: '', image: '', enabled: true, optional: false, fields: [{ key: 'name', type: 'text', label: 'Full name', required: true, enabled: true }] }] }

/** The registration form the admin configured (Admin > Settings > Signup questions). */
export default function useSignupConfig() {
  const [config, setConfig] = useState(null)
  useEffect(() => {
    let alive = true
    publicAPI.signupConfig().then((c) => alive && setConfig(c)).catch(() => alive && setConfig(FALLBACK))
    return () => { alive = false }
  }, [])
  return config
}
