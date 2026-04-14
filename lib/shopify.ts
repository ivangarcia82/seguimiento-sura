import type {
  ShopifyOrdersResponse,
  ShopifyOrderDetailResponse,
  ShopifyInventoryResponse,
  InventoryRow,
  ShopifyOrder,
  ShopifyOrderDetail,
} from '@/types/shopify'

const PAGE_SIZE = 50 // Shopify Admin API max is 250; 50 is a practical page size

export async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const domain = process.env.SHOPIFY_SHOP_DOMAIN
  const token = process.env.SHOPIFY_ACCESS_TOKEN
  if (!domain || !token) {
    throw new Error(
      'Missing required env vars: SHOPIFY_SHOP_DOMAIN and SHOPIFY_ACCESS_TOKEN must be set'
    )
  }
  const endpoint = `https://${domain}/admin/api/2026-04/graphql.json`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store', // Next.js: disable fetch cache so each request gets live data
  })

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.status} ${response.statusText}`)
  }

  const json = await response.json()
  if (json.errors) {
    const messages = (json.errors as Array<{ message: string }>)
      .map((e: { message: string }) => e.message)
      .join('; ')
    throw new Error(`Shopify GraphQL error: ${messages}`)
  }

  return json.data as T
}

const ORDERS_QUERY = `
  query GetOrders($first: Int!, $after: String) {
    orders(first: $first, after: $after, sortKey: CREATED_AT, reverse: true) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          name
          createdAt
          displayFinancialStatus
          displayFulfillmentStatus
          totalPriceSet { shopMoney { amount currencyCode } }
          customer { firstName lastName email phone }
          lineItems(first: 10) {
            edges {
              node {
                title
                quantity
                variant { title price image { url } }
              }
            }
          }
        }
      }
    }
  }
`

const ORDER_DETAIL_QUERY = `
  query GetOrder($id: ID!) {
    order(id: $id) {
      id
      name
      createdAt
      note
      displayFinancialStatus
      displayFulfillmentStatus
      totalPriceSet { shopMoney { amount currencyCode } }
      subtotalPriceSet { shopMoney { amount currencyCode } }
      totalTaxSet { shopMoney { amount currencyCode } }
      totalDiscountsSet { shopMoney { amount currencyCode } }
      customer { firstName lastName email phone }
      shippingAddress { address1 address2 city province country zip }
      billingAddress { address1 address2 city province country zip }
      lineItems(first: 50) {
        edges {
          node {
            title
            quantity
            variant { title price image { url } }
          }
        }
      }
      fulfillments {
        status
        trackingInfo { number url }
      }
    }
  }
`

const INVENTORY_QUERY = `
  query GetInventory($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          title
          variants(first: 100) {
            edges {
              node {
                id
                title
                sku
                price
                inventoryQuantity
              }
            }
          }
        }
      }
    }
  }
`

export async function getOrders(
  after?: string
): Promise<{ orders: ShopifyOrder[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } }> {
  const data = await shopifyFetch<ShopifyOrdersResponse>(ORDERS_QUERY, {
    first: PAGE_SIZE,
    after: after ?? null,
  })
  return {
    orders: data.orders.edges.map((e) => e.node),
    pageInfo: data.orders.pageInfo,
  }
}

export async function getOrderById(id: string): Promise<ShopifyOrderDetail | null> {
  if (!id.startsWith('gid://')) {
    throw new Error(`Invalid Shopify order ID format. Expected GID (gid://shopify/Order/...), got: "${id}"`)
  }
  const data = await shopifyFetch<ShopifyOrderDetailResponse>(ORDER_DETAIL_QUERY, { id })
  return data.order
}

export async function getInventory(after?: string): Promise<{
  rows: InventoryRow[]
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
}> {
  const data = await shopifyFetch<ShopifyInventoryResponse>(INVENTORY_QUERY, {
    first: PAGE_SIZE,
    after: after ?? null,
  })

  // Note: variants are limited to 100 per product. Products with more variants
  // will be silently truncated. This is acceptable for most stores.
  const rows: InventoryRow[] = data.products.edges.flatMap(({ node: product }) =>
    product.variants.edges.map(({ node: variant }) => ({
      productTitle: product.title,
      variantTitle: variant.title,
      sku: variant.sku ?? '',
      price: variant.price,
      stock: variant.inventoryQuantity,
    }))
  )

  return { rows, pageInfo: data.products.pageInfo }
}
