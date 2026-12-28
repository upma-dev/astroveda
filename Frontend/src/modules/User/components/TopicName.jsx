import { t, noTr } from '@/i18n/astroTerms'

/** A page or group name (given in English) in our own Hindi when the app is in Hindi. A name we have no Hindi for is left to the page translator. */
export default function TopicName({ name }) {
  const own = noTr(t(name))
  return own.translate ? <span {...own}>{t(name)}</span> : name
}
