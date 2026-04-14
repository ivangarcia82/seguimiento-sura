// types/shopify.ts

export interface ShopifyMoney {
  amount: string
  currencyCode: string
}

export interface ShopifyMoneySet {
  shopMoney: ShopifyMoney
}

export interface ShopifyCustomer {
  firstName: string | null
  lastName: string | null
  email: string | null
  phone: string | null
}

export interface ShopifyAddress {
  address1: string | null
  address2: string | null
  city: string | null
  province: string | null
  country: string | null
  zip: string | null
}

export interface ShopifyVariantInLine {
  title: string
  price: string
  image: { url: string } | null
}

export interface ShopifyLineItem {
  title: string
  quantity: number
  variant: ShopifyVariantInLine | null
}

export interface ShopifyFulfillmentTracking {
  number: string | null
  url: string | null
}

export interface ShopifyFulfillment {
  status: string
  trackingInfo: ShopifyFulfillmentTracking[]
}

export interface ShopifyOrder {
  id: string
  name: string
  createdAt: string
  displayFinancialStatus: string
  displayFulfillmentStatus: string
  totalPriceSet: ShopifyMoneySet
  customer: ShopifyCustomer | null
  lineItems: {
    edges: Array<{ node: ShopifyLineItem }>
  }
}

export interface ShopifyOrderDetail extends ShopifyOrder {
  note: string | null
  subtotalPriceSet: ShopifyMoneySet
  totalTaxSet: ShopifyMoneySet
  totalDiscountsSet: ShopifyMoneySet
  shippingAddress: ShopifyAddress | null
  billingAddress: ShopifyAddress | null
  fulfillments: ShopifyFulfillment[]
}

export interface ShopifyPageInfo {
  hasNextPage: boolean
  endCursor: string | null
}

export interface ShopifyOrdersResponse {
  orders: {
    pageInfo: ShopifyPageInfo
    edges: Array<{ node: ShopifyOrder }>
  }
}

export interface ShopifyOrderDetailResponse {
  order: ShopifyOrderDetail | null
}

export interface ShopifyVariant {
  id: string
  title: string
  sku: string | null
  price: string
  inventoryQuantity: number | null
}

export interface ShopifyProduct {
  title: string
  variants: {
    edges: Array<{ node: ShopifyVariant }>
  }
}

export interface ShopifyInventoryResponse {
  products: {
    pageInfo: ShopifyPageInfo
    edges: Array<{ node: ShopifyProduct }>
  }
}

// Tipo aplanado para mostrar en tabla de inventario
export interface InventoryRow {
  productTitle: string
  variantTitle: string
  sku: string
  price: string
  stock: number | null
}
