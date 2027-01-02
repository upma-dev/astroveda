// Settings that apply to the whole product (Astrology and E-commerce): one group per app, then the website, legal pages and e-mails.
export const globalMenu = [
  {
    type: 'section',
    label: 'USER APP MANAGEMENT',
    items: [
      { type: 'link', label: 'Login page', path: '/admin/global/login-screens', icon: 'LogIn' },
      { type: 'link', label: 'Home slider & banners', path: '/admin/global/slider', icon: 'GalleryHorizontal' },
      { type: 'link', label: 'Home poster & sections', path: '/admin/global/poster', icon: 'LayoutTemplate' },
      { type: 'link', label: 'Colours & theme', path: '/admin/global/colours', icon: 'Palette' },
      { type: 'link', label: 'Signup questions', path: '/admin/global/signup', icon: 'ListChecks' },
    ],
  },
  {
    type: 'section',
    label: 'ASTROLOGER & VENDOR APP',
    items: [
      { type: 'link', label: 'Astrologer login', path: '/admin/global/login-astrologer', icon: 'LogIn' },
      { type: 'link', label: 'Vendor login', path: '/admin/global/login-vendor', icon: 'LogIn' },
      // DELIVERY BOY (OFF): { type: 'link', label: 'Delivery boy login', path: '/admin/global/login-delivery', icon: 'Truck' },
      { type: 'link', label: 'Partner app colours', path: '/admin/global/partner-colours', icon: 'Palette' },
      { type: 'link', label: 'Registration & KYC rules', path: '/admin/global/partner-signup', icon: 'ListChecks' },
    ],
  },
  {
    type: 'section',
    label: 'LANDING PAGE',
    items: [
      { type: 'link', label: 'Landing page', path: '/admin/global/landing', icon: 'Globe' },
      { type: 'link', label: 'Footer & contact', path: '/admin/global/landing?tab=footer', icon: 'LayoutTemplate' },
    ],
  },
  {
    type: 'section',
    label: 'LEGAL PAGES',
    items: [
      { type: 'link', label: 'Terms & Conditions', path: '/admin/global/legal?tab=terms', icon: 'FileText' },
      { type: 'link', label: 'Privacy Policy', path: '/admin/global/legal?tab=privacy', icon: 'FileText' },
      { type: 'link', label: 'Refund Policy', path: '/admin/global/legal?tab=refund', icon: 'FileText' },
    ],
  },
  {
    type: 'section',
    label: 'AUTOMATIC E-MAILS',
    items: [{ type: 'link', label: 'Messages & Bills', path: '/admin/global/messages', icon: 'Mail' }],
  },
  {
    type: 'section',
    label: 'SYSTEM',
    items: [
      { type: 'link', label: 'Business details', path: '/admin/global/business', icon: 'Store' },
    ],
  },
  {
    type: 'section',
    label: 'DEVELOPER',
    items: [
      { type: 'link', label: 'Env keys', path: '/admin/global/env', icon: 'Settings' },
      { type: 'link', label: 'Developer settings', path: '/admin/global/developer', icon: 'ListChecks' },
      { type: 'link', label: 'App control', path: '/admin/global/control', icon: 'Settings' },
    ],
  },
]
