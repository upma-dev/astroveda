import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'

/** How people reach us, as [icon, words, link]: from the landing page's footer, or else Admin > Global > Business & logos. */
export const contactsOf = (footer = {}, business = {}) => {
  const phone = footer.phone || business.phone
  const email = footer.email || business.email
  const address = footer.address || business.address
  const wa = footer.whatsapp ? `https://wa.me/${footer.whatsapp.replace(/\D/g, '')}` : ''
  return [
    phone && [Phone, phone, `tel:${phone.replace(/\s/g, '')}`],
    wa && [MessageCircle, 'WhatsApp us', wa],
    email && [Mail, email, `mailto:${email}`],
    address && [MapPin, address, null],
  ].filter(Boolean)
}
