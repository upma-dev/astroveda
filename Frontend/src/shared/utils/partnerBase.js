// The partner panel exists under two URLs: /astrologer/* for astrologers and /vendor/* for vendors (same screens, separate apps).
// API calls keep using /vendor/... (that is the server's path, not a page).
export const partnerBase = () => (typeof window !== 'undefined' && window.location.pathname.startsWith('/astrologer') ? '/astrologer' : '/vendor')

/** Notification links come from the server as /vendor/...; inside the astrologer panel they must open /astrologer/... */
export const mapPartnerLink = (link) => (typeof link === 'string' && /^\/vendor(\/|$)/.test(link) ? partnerBase() + link.slice('/vendor'.length) : link)
