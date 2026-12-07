export const mixedChanges = {
  id: 'mixed',
  label: 'Alterações combinadas',
  description: 'Um cenário completo de revisão',
  before: `function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

function legacyDiscount(total) {
  return total * 0.9;
}

function validateOrder(order) {
  return order.items.length > 0;
}

function formatCurrency(value) {
  return "R$ " + value.toFixed(2);
}

function createReceipt(order) {
  return { id: order.id, total: calculateTotal(order.items) };
}`,
  after: `function validateOrder(order) {
  return order.items.length > 0;
}

function formatCurrency(value) {
  return "R$ " + value.toFixed(2);
}

function calculateShipping(distance) {
  return Math.max(10, distance * 2);
}

function createReceipt(order) {
  return { id: order.id, total: calculateTotal(order.items), status: "ready" };
}

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}`,
}
