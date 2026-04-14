import { shopifyFetch } from '@/lib/shopify'

// Mock global fetch
global.fetch = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  process.env.SHOPIFY_SHOP_DOMAIN = 'test-store.myshopify.com'
  process.env.SHOPIFY_ACCESS_TOKEN = 'test-token'
})

describe('shopifyFetch', () => {
  it('hace POST al endpoint correcto con los headers de autenticación', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { orders: { edges: [] } } }),
    })

    await shopifyFetch('{ orders { edges { node { id } } } }')

    expect(global.fetch).toHaveBeenCalledWith(
      'https://test-store.myshopify.com/admin/api/2026-04/graphql.json',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': 'test-token',
        }),
      })
    )
  })

  it('lanza error cuando el status HTTP no es ok', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
    })

    await expect(shopifyFetch('{ shop { name } }')).rejects.toThrow(
      'Shopify API error: 401 Unauthorized'
    )
  })

  it('lanza error cuando GraphQL devuelve errors', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        errors: [{ message: 'Field does not exist' }],
      }),
    })

    await expect(shopifyFetch('{ badField }')).rejects.toThrow(
      'Shopify GraphQL error: Field does not exist'
    )
  })

  it('devuelve data cuando la respuesta es correcta', async () => {
    const mockData = { shop: { name: 'Test Store' } }
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: mockData }),
    })

    const result = await shopifyFetch<typeof mockData>('{ shop { name } }')
    expect(result).toEqual(mockData)
  })

  it('pasa variables en el body de la request', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: {} }),
    })

    await shopifyFetch('query($id: ID!) { order(id: $id) { id } }', { id: 'gid://shopify/Order/1' })

    const callBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)
    expect(callBody.variables).toEqual({ id: 'gid://shopify/Order/1' })
  })

  it('lanza error cuando faltan variables de entorno', async () => {
    delete process.env.SHOPIFY_SHOP_DOMAIN
    await expect(shopifyFetch('{ shop { name } }')).rejects.toThrow(
      'Missing required env vars'
    )
  })
})
