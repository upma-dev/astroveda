export const ecommerceMenu = [
  { type: 'link', label: 'Dashboard', path: '/admin/ecommerce', icon: 'LayoutDashboard' },
  // in the order things are needed: set the shop up, add what is sold, then handle orders
  {
    type: 'section',
    label: 'SHOP SETUP',
    items: [
      { type: 'link', label: 'Categories', path: '/admin/ecommerce/categories', icon: 'FolderTree' },
      { type: 'link', label: 'Shop GST & Delivery', path: '/admin/ecommerce/pricing', icon: 'Truck' },
      { type: 'link', label: 'Tax & Charges', path: '/admin/ecommerce/tax-charges', icon: 'Percent' },
      { type: 'link', label: 'Courier Partners', path: '/admin/ecommerce/couriers', icon: 'Truck' },
      { type: 'link', label: 'Shipping & Delivery', path: '/admin/ecommerce/shipping', icon: 'Truck' },
    ],
  },
  {
    type: 'section',
    label: 'PRODUCTS',
    items: [
      { type: 'link', label: 'Vendors', path: '/admin/ecommerce/vendors', icon: 'Users' },
      { type: 'link', label: 'Products', path: '/admin/ecommerce/products', icon: 'Package' },
      { type: 'link', label: 'Vendor Listings', path: '/admin/ecommerce/vendor-products', icon: 'Store' },
      { type: 'link', label: 'Inventory & Stock', path: '/admin/ecommerce/inventory', icon: 'Boxes' },
      { type: 'link', label: 'Coupons & Offers', path: '/admin/ecommerce/coupons', icon: 'Ticket' },
    ],
  },
  {
    type: 'section',
    label: 'ORDERS',
    items: [
      { type: 'link', label: 'Orders', path: '/admin/ecommerce/orders', icon: 'ShoppingBag' },
      { type: 'link', label: 'Returns & Refunds', path: '/admin/ecommerce/returns', icon: 'Undo2' },
      { type: 'link', label: 'Customer Support', path: '/admin/ecommerce/support', icon: 'LifeBuoy' },
    ],
  },
  {
    type: 'section',
    label: 'PAYMENTS',
    items: [
      { type: 'link', label: 'Transactions', path: '/admin/ecommerce/transactions', icon: 'Receipt' },
      { type: 'link', label: 'Vendor Payouts', path: '/admin/ecommerce/payouts', icon: 'Wallet' },
    ],
  },
  {
    type: 'section',
    label: 'REPORTS',
    items: [
      { type: 'link', label: 'Sales & Order Reports', path: '/admin/ecommerce/reports', icon: 'FileText' },
      { type: 'link', label: 'GST Report', path: '/admin/ecommerce/tax-charges?tab=report', icon: 'FileText' },
    ],
  },
]
