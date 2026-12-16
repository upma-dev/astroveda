import { UserPlus, LogIn, Repeat } from 'lucide-react'
import { Button, Modal } from './ui'

const COPY = {
  NOT_REGISTERED: { icon: UserPlus, title: 'No account found', body: (p) => `+91 ${p} is not registered yet. Create an account to continue.`, action: 'Create account' },
  ALREADY_REGISTERED: { icon: LogIn, title: 'Account already exists', body: (p) => `+91 ${p} already has an account. Please log in instead.`, action: 'Go to login' },
  // the server's own message says which login this number belongs to
  WRONG_ACCOUNT_TYPE: { icon: Repeat, title: 'Different login', body: (_p, n) => n.message, action: 'Switch login' },
}

/** Popup shown when the number does not match the chosen option (login without an account / sign up with one). */
export default function AccountNotice({ notice, phone, onConfirm, onClose }) {
  const c = notice && COPY[notice.code]
  if (!c) return null
  const Icon = c.icon
  return (
    <Modal
      title={c.title}
      onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="gold" onClick={onConfirm}>{c.action}</Button></>}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600"><Icon className="h-5 w-5" /></span>
        <p className="pt-1 text-sm text-slate-700">{c.body(phone, notice)}</p>
      </div>
    </Modal>
  )
}
