// Price formatting. Vehicles default to INR; records imported from the design
// reference dataset carry currency: 'USD'.
const SYMBOL = { INR: '₹', USD: '$' }
export function formatPrice(vehicleOrPrice, currency) {
  const price = typeof vehicleOrPrice === 'object' ? vehicleOrPrice?.price : vehicleOrPrice
  const cur = currency || (typeof vehicleOrPrice === 'object' && vehicleOrPrice?.currency) || 'INR'
  if (price == null || Number.isNaN(Number(price))) return 'N/A'
  return `${SYMBOL[cur] || ''}${Number(price).toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US')}`
}
