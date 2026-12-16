// Same shape as Eqosy's adminSidebarMenu: link | expandable | section.
export const astrologyMenu = [
  { type: 'link', label: 'Dashboard', path: '/admin/astrology', icon: 'LayoutDashboard' },
  {
    type: 'section',
    label: 'USERS',
    items: [
      { type: 'link', label: 'Users', path: '/admin/astrology/users', icon: 'Users' },
      { type: 'link', label: 'Complaints & Support', path: '/admin/astrology/complaints', icon: 'LifeBuoy' },
    ],
  },
  {
    type: 'section',
    label: 'ASTROLOGER MANAGEMENT',
    items: [
      {
        type: 'expandable',
        label: 'Astrologers',
        icon: 'Moon',
        subItems: [
          { label: 'Astrologers List', path: '/admin/astrology/astrologers' },
          { label: 'Joining Requests', path: '/admin/astrology/astrologers/requests' },
          { label: 'Selfie Verification', path: '/admin/astrology/selfies' },
          { label: 'Categories & Specializations', path: '/admin/astrology/astrologers/categories' },
        ],
      },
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
    label: 'SERVICES & CONTENT',
    items: [
      {
        type: 'expandable',
        label: 'Services & Content',
        icon: 'Sparkles',
        subItems: [
          { label: 'Astrology Services', path: '/admin/astrology/services' },
          { label: 'Horoscope Content', path: '/admin/astrology/horoscope' },
          { label: 'Reports (Kundli / PDF)', path: '/admin/astrology/service-reports' },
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
          { label: 'Reports, Kundli & PDF', path: '/admin/astrology/pricing?tab=reports' },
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
