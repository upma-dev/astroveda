import useApi from '@/shared/hooks/useApi'
import { Empty, ErrorNote, Spinner } from '@user/components/common'
import { ServiceList, VipBadge, groupServices } from '@user/components/ServiceParts'

/** "View All" of the home screen's services: every service, under its category. */
export default function Services() {
  const { data, loading, error, reload } = useApi('/user/services')
  if (loading) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  const groups = groupServices(data.categories, data.services)
  return (
    <div className="space-y-5 p-4">
      <h1 className="font-[Cormorant_Garamond] text-2xl font-bold text-indigo-950 dark:text-cream">{data.title || 'Our Services'}</h1>
      {groups.length === 0 && <Empty>No services are available yet. Please check back soon.</Empty>}
      {groups.map((g) => (
        <section key={g._id}>
          <h2 className="mb-2 flex items-center gap-2 text-[15px] font-semibold text-indigo-950 dark:text-cream">{g.name}{g.vip && <VipBadge />}</h2>
          <ServiceList items={g.items} />
        </section>
      ))}
    </div>
  )
}
