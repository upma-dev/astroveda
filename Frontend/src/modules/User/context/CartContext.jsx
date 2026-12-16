import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CartContext = createContext(null)
const KEY = 'as_cart'

/** One cart line per product + option (e.g. the red and the blue one are two lines). */
export const lineKey = (i) => `${i.product._id}:${i.variant?._id || ''}`

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
  })
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(items)), [items])
  // another tab placed the order or changed the cart: show the same here, instead of bringing old items back
  useEffect(() => {
    const sync = (e) => {
      if (e.key !== KEY || e.newValue === JSON.stringify(items)) return
      try { setItems(JSON.parse(e.newValue || '[]')) } catch { setItems([]) }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [items])

  const value = useMemo(() => ({
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.product.price * i.qty, 0),
    add: (product, variant = null, qty = 1) => setItems((list) => {
      const stock = variant ? variant.stock : product.stock
      const key = `${product._id}:${variant?._id || ''}`
      const found = list.find((i) => lineKey(i) === key)
      if (found) return list.map((i) => (i === found ? { ...i, qty: Math.min(i.qty + qty, Math.max(stock, 1), 20) } : i))
      const price = variant && variant.price > 0 ? variant.price : product.price
      return [...list, {
        product: { _id: product._id, name: product.name, price, imageUrl: variant?.imageUrl || product.imageUrl, stock },
        variant: variant ? { _id: variant._id, label: variant.label, value: variant.value, colorHex: variant.colorHex } : null,
        qty: Math.min(qty, Math.max(stock, 1), 20),
      }]
    }),
    setQty: (key, qty) => setItems((list) => list.map((i) => (lineKey(i) === key ? { ...i, qty: Math.max(1, Math.min(qty, i.product.stock || 20, 20)) } : i))),
    remove: (key) => setItems((list) => list.filter((i) => lineKey(i) !== key)),
    clear: () => setItems([]),
  }), [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
