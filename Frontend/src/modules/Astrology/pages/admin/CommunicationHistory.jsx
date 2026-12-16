import TabbedPage from '@/shared/components/TabbedPage'
import { formatDateTime } from '@/shared/utils/format'

const mmss = (s) => (s ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : '—')

const chatColumns = [
  { key: 'bookingId', label: 'Booking' },
  { key: 'customer.name', label: 'User', type: 'avatar', sub: (r) => r.customer?.phone },
  { key: 'astrologer.name', label: 'Astrologer' },
  { key: 'messages', label: 'Messages' },
  { key: 'lastText', label: 'Last message', render: (r) => <span className="block max-w-[220px] truncate text-slate-600">{r.lastText}</span>, text: (r) => r.lastText },
  { key: 'lastAt', label: 'Last activity', render: (r) => formatDateTime(r.lastAt), text: (r) => formatDateTime(r.lastAt) },
  { key: 'status', label: 'Status', type: 'badge' },
]

const callColumns = [
  { key: 'booking.bookingId', label: 'Booking' },
  { key: 'caller.name', label: 'Caller', render: (r) => <span>{r.caller?.name} <span className="text-xs text-slate-400">({r.caller?.role === 'USER' ? 'user' : 'astrologer'})</span></span>, text: (r) => r.caller?.name },
  { key: 'callee.name', label: 'Receiver' },
  { key: 'mode', label: 'Type', render: (r) => <span className="capitalize">{r.mode}</span>, text: (r) => r.mode },
  { key: 'createdAt', label: 'Started', render: (r) => formatDateTime(r.createdAt), text: (r) => formatDateTime(r.createdAt) },
  { key: 'durationSec', label: 'Duration', render: (r) => mmss(r.durationSec), text: (r) => mmss(r.durationSec) },
  { key: 'provider', label: 'Via', render: (r) => <span className="uppercase text-xs text-slate-500">{r.provider}</span>, text: (r) => r.provider },
  { key: 'status', label: 'Outcome', type: 'badge' },
]

export default function CommunicationHistory() {
  return (
    <TabbedPage
      title="Chat & Call History"
      subtitle="Every chat conversation and every audio / video call between users and astrologers"
      tabs={[
        { key: 'chats', label: 'Chats', config: { title: 'Chat conversations', endpoint: '/admin/astrology/chats', searchPlaceholder: 'Search by booking ID', exportName: 'chat-history', columns: chatColumns, actions: [{ label: 'View chat', tone: 'primary', to: (r) => `/admin/astrology/chats/${r._id}` }] } },
        { key: 'video', label: 'Video calls', config: { title: 'Video calls', endpoint: '/admin/astrology/calls', baseParams: { mode: 'video' }, hideSearch: true, exportName: 'video-calls', filters: [{ key: 'status', label: 'outcomes', options: ['ended', 'missed', 'declined', 'cancelled'] }], columns: callColumns } },
        { key: 'audio', label: 'Audio calls', config: { title: 'Audio calls', endpoint: '/admin/astrology/calls', baseParams: { mode: 'audio' }, hideSearch: true, exportName: 'audio-calls', filters: [{ key: 'status', label: 'outcomes', options: ['ended', 'missed', 'declined', 'cancelled'] }], columns: callColumns } },
      ]}
    />
  )
}
