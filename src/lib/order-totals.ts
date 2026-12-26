export function orderTotals(items: { price: number; quantity: number }[]) {
  const cents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const shipping = cents > 50000 || cents === 0 ? 0 : 45;
  const tax = Math.round(cents * 21 / 100) / 100;
  const subtotal = cents / 100;
  return { subtotal, shipping, tax, total: Math.round((subtotal + shipping + tax) * 100) / 100 };
}
