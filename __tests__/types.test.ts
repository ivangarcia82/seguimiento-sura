import type { ShopifyOrder, InventoryRow, ShopifyPageInfo } from '@/types/shopify'

describe('Shopify types', () => {
  it('ShopifyOrder tiene los campos requeridos', () => {
    const order: ShopifyOrder = {
      id: 'gid://shopify/Order/1',
      name: '#1001',
      createdAt: '2026-01-01T00:00:00Z',
      displayFinancialStatus: 'PAID',
      displayFulfillmentStatus: 'FULFILLED',
      totalPriceSet: { shopMoney: { amount: '100.00', currencyCode: 'MXN' } },
      customer: { firstName: 'Ana', lastName: 'García', email: 'ana@test.com', phone: null },
      lineItems: { edges: [] },
    }
    expect(order.name).toBe('#1001')
  })

  it('InventoryRow tiene los campos requeridos', () => {
    const row: InventoryRow = {
      productTitle: 'Playera',
      variantTitle: 'Talla M',
      sku: 'PLAY-M-001',
      price: '250.00',
      stock: 10,
    }
    expect(row.stock).toBe(10)
  })

  it('ShopifyPageInfo tiene hasNextPage y endCursor', () => {
    const info: ShopifyPageInfo = { hasNextPage: true, endCursor: 'abc123' }
    expect(info.hasNextPage).toBe(true)
  })
})
