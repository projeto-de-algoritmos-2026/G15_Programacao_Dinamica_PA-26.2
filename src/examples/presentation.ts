/** Pequeno o suficiente para exibir a matriz completa em um único bloco de 16 × 16. */
export const presentation = {
  id: 'presentation',
  label: 'Apresentação · revisão de estoque',
  description: 'Cenário curto com matriz completa e LIS única',
  before: `function subtotal(qty) { return qty * 10; }

function legacyCoupon() { return 5; }

function hasStock(qty) { return qty > 0; }

function label() { return "Estoque"; }`,
  after: `function hasStock(qty) { return qty > 0; }

function label() { return "Estoque"; }

function subtotal(qty) { return qty * 12; }

function shipping() { return 8; }`,
}
