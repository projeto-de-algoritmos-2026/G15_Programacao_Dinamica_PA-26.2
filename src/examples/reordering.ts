export const reordering = {
  id: 'reordering',
  label: 'Reordenação',
  description: 'Mesmo conteúdo, outra organização',
  before: `function validateOrder(order) {
  return order.items.length > 0;
}

function calculateShipping(distance) {
  return distance * 2;
}

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

function createReceipt(order) {
  return { id: order.id, total: calculateTotal(order.items) };
}`,
  after: `function calculateShipping(distance) {
  return distance * 2;
}

function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

function createReceipt(order) {
  return { id: order.id, total: calculateTotal(order.items) };
}

function validateOrder(order) {
  return order.items.length > 0;
}`,
}
