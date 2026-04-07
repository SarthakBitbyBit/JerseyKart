const config = require("../config");

function getDiscountedPrice(product) {
  if (!product.discountPercentage) {
    return product.price;
  }

  const discountAmount = Math.round((product.price * product.discountPercentage) / 100);
  return product.price - discountAmount;
}

function calculateCartTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shippingFee = subtotal >= config.freeShippingMinOrder || subtotal === 0 ? 0 : config.shippingFlatFee;
  const total = subtotal + shippingFee;

  return {
    currency: config.defaultCurrency,
    subtotal,
    shippingFee,
    total
  };
}

module.exports = {
  getDiscountedPrice,
  calculateCartTotals
};
