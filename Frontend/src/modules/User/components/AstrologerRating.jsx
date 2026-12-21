import { AnimatePresence } from 'framer-motion'
import { appAPI } from '@/services/api'
import RatingPopup from '@user/components/RatingPopup'
import { Avatar } from '@user/components/common'

const TAGS = ['Knowledgeable', 'Accurate', 'Polite', 'Patient', 'Helpful remedies', 'Value for money']

/** Rate an astrologer after a finished session. `booking` is a completed booking; `onClose(done)` tells whether it was sent. */
export default function AstrologerRating({ booking, onClose }) {
  const a = booking?.astrologer
  return (
    <AnimatePresence>
      {booking && (
        <RatingPopup
          key={booking._id}
          title={`How was ${a?.name || 'your session'}?`}
          subtitle="Your rating is shown to other users and to the astrologer."
          avatar={<Avatar src={a?.imageUrl} name={a?.name} size={56} className="!rounded-full" />}
          tags={TAGS}
          placeholder="Share your experience (optional)"
          submitLabel="Submit rating"
          thanks="Thanks for rating!"
          thanksText={`${a?.name || 'The astrologer'} will see your feedback right away.`}
          onSubmit={({ rating, comment, tags }) => appAPI.post(`/user/bookings/${booking._id}/review`, { rating, review: [tags.join(' · '), comment].filter(Boolean).join(' — ') })}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
