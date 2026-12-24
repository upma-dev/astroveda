// Same shape as Eqosy's adminSidebarMenu: link | expandable | section.
export const astrologyMenu = [
  { type: 'link', label: 'Dashboard', path: '/admin/astrology', icon: 'LayoutDashboard' },
  // set things up in this order: each step is used by the next one
  {
    type: 'section',
    label: 'SETUP',
    items: [
      { type: 'link', label: 'Categories', path: '/admin/astrology/astrologers/categories', icon: 'Tags' },
      { type: 'link', label: 'Services', path: '/admin/astrology/services', icon: 'Sparkles' },
      {
        type: 'expandable',
        label: 'Astrologers',
        icon: 'Moon',
        subItems: [
          { label: 'Astrologers List & Services', path: '/admin/astrology/astrologers' },
          { label: 'Joining Requests', path: '/admin/astrology/astrologers/requests' },
          { label: 'Selfie Verification', path: '/admin/astrology/selfies' },
        ],
      },
    ],
  },
  {
    type: 'section',
    label: 'PRICING & FEES',
    items: [
      {
        type: 'expandable',
        label: 'Consultation Pricing',
        icon: 'Tags',
        subItems: [
          { label: 'Chat / Call Rates & GST', path: '/admin/astrology/pricing?tab=consultation' },
          { label: 'Session Time & Reasons', path: '/admin/astrology/pricing?tab=session' },
          { label: 'All Prices (Kundli, PDF)', path: '/admin/astrology/pricing?tab=reports' },
          { label: 'Bill & E-mail', path: '/admin/astrology/pricing?tab=bill' },
        ],
      },
      { type: 'link', label: 'Astrologer Rates & Commission', path: '/admin/astrology/rates', icon: 'Percent' },
      { type: 'link', label: 'Subscription Plans', path: '/admin/astrology/subscriptions', icon: 'Crown' },
      { type: 'link', label: 'Commission & Gateway', path: '/admin/astrology/commission', icon: 'Percent' },
    ],
  },
  {
    type: 'section',
    label: 'USERS',
    items: [
      { type: 'link', label: 'Users', path: '/admin/astrology/users', icon: 'Users' },
      { type: 'link', label: 'Complaints & Support', path: '/admin/astrology/complaints', icon: 'LifeBuoy' },
      { type: 'link', label: 'App Ratings', path: '/admin/astrology/app-ratings', icon: 'Star' },
    ],
  },
  {
    type: 'section',
    label: 'CONSULTATIONS',
    items: [
      { type: 'link', label: 'Bookings', path: '/admin/astrology/consultations', icon: 'CalendarClock' },
      { type: 'link', label: 'Chat & Call History', path: '/admin/astrology/chats', icon: 'MessagesSquare' },
      { type: 'link', label: 'Disputes & Refunds', path: '/admin/astrology/disputes', icon: 'AlertTriangle' },
    ],
  },
  {
    type: 'section',
    label: 'CONTENT',
    items: [
      { type: 'link', label: 'AI Astrologers', path: '/admin/astrology/ai-astrologers', icon: 'Sparkles' },
      { type: 'link', label: 'Consult Chips', path: '/admin/astrology/consult-chips', icon: 'Tags' },
      { type: 'link', label: 'Sketch, Palm & Mole', path: '/admin/astrology/specials', icon: 'Sparkles' },
      { type: 'link', label: 'Home Tiles', path: '/admin/astrology/home-tiles', icon: 'LayoutTemplate' },
      { type: 'link', label: 'Horoscope Content', path: '/admin/astrology/horoscope', icon: 'FileText' },
      { type: 'link', label: 'Kundli Records', path: '/admin/astrology/kundli-records', icon: 'FileText' },
    ],
  },
  {
    type: 'section',
    label: 'PAYMENTS',
    items: [
      { type: 'link', label: 'Transactions', path: '/admin/astrology/transactions', icon: 'Receipt' },
      { type: 'link', label: 'Astrologer Payouts', path: '/admin/astrology/payouts', icon: 'Wallet' },
    ],
  },
  {
    type: 'section',
    label: 'MARKETING',
    items: [
      { type: 'link', label: 'Banners', path: '/admin/astrology/banners', icon: 'Image' },
      { type: 'link', label: 'Broadcast & Notifications', path: '/admin/astrology/push', icon: 'Bell' },
    ],
  },
  {
    type: 'section',
    label: 'SYSTEM',
    items: [
      { type: 'link', label: 'Reports', path: '/admin/astrology/reports', icon: 'FileText' },
    ],
  },
]
