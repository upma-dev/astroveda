import { useSearchParams } from 'react-router-dom'
import { PageShell, Card } from './ui'
import ResourcePage from './ResourcePage'
import { cn } from '@/shared/utils/cn'

/** Page with tabs; each tab is either a ResourcePage `config` or a custom `render()`, with an optional `top` above it. Active tab lives in ?tab= */
export default function TabbedPage({ title, subtitle, tabs, initial }) {
  const [params, setParams] = useSearchParams()
  const active = tabs.find((t) => t.key === params.get('tab')) || tabs.find((t) => t.key === initial) || tabs[0]

  return (
    <PageShell title={title} subtitle={subtitle}>
      {tabs.length > 1 && (
        <div className="mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setParams({ tab: t.key }, { replace: true })}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all',
                t.key === active.key ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {active.top}
      {active.config ? <ResourcePage key={active.key} config={active.config} /> : <Card key={active.key}>{active.render()}</Card>}
    </PageShell>
  )
}
