// Razorpay's checkout window script, loaded only when someone pays
let scriptLoading
export const loadCheckout = () => {
  if (window.Razorpay) return Promise.resolve()
  scriptLoading ||= new Promise((resolve, reject) => {
    const el = Object.assign(document.createElement('script'), { src: 'https://checkout.razorpay.com/v1/checkout.js', onload: resolve, onerror: () => { scriptLoading = null; reject(new Error('Could not load the payment window. Check your internet and try again.')) } })
    document.body.appendChild(el)
  })
  return scriptLoading
}

/**
 * Opens Razorpay's window for an order the server made ({ orderId, amount, currency, keyId, name, phone, email }).
 * `onPaid(response)` gets razorpay_payment_id, razorpay_order_id and razorpay_signature, to be sent to the server to check.
 * `onStop(message)` runs if the person closes the window or the payment fails: no money was taken.
 */
export const openCheckout = (order, { description, onPaid, onStop }) => {
  const rzp = new window.Razorpay({
    key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
    name: 'Astro Samadhan', description, theme: { color: '#1e1b4b' },
    prefill: { name: order.name, contact: order.phone, email: order.email },
    handler: onPaid,
    modal: { ondismiss: () => onStop('Payment cancelled. No money was taken.') },
  })
  rzp.on('payment.failed', (r) => onStop(r.error?.description || 'The payment failed. No money was taken.', true))
  rzp.open()
}
