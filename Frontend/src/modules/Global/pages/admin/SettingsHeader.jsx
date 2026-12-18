/** Page heading of the system screens: a dark icon tile, the title and one line about it. */
export default function SettingsHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-950 text-white"><Icon className="h-6 w-6" /></span>
      <div><h1 className="text-2xl font-bold text-slate-900">{title}</h1><p className="text-sm text-slate-500">{subtitle}</p></div>
    </div>
  )
}
