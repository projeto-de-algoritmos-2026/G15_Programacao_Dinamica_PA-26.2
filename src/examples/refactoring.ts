export const refactoring = {
  id: 'refactoring',
  label: 'Refatoração',
  description: 'Alterações internas e formatação',
  before: `function calculateTotal(items) {
  return items.reduce((total, item) => total + item.price, 0);
}

function formatCurrency(value) {
  return "R$ " + value.toFixed(2);
}

function isInStock(product) {
  return product.stock > 0;
}`,
  after: `function calculateTotal(items) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

function formatCurrency(value) {
  return "R$ " + value.toFixed(2);
}

// Apenas formatação: os tokens são preservados.
function isInStock ( product )
{
    return product.stock > 0;
}`,
}
