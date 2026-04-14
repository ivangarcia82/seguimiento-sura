# Shopify Dashboard — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir un dashboard de solo lectura en Next.js 16 para consultar pedidos e inventario de Shopify, con autenticación multi-usuario por usuario/contraseña.

**Architecture:** Next.js 16 App Router con Server Components que hacen fetch a la Shopify Admin GraphQL API (2026-04) en cada carga de página. NextAuth v4 con Credentials Provider protege las rutas. Las credenciales de Shopify viven únicamente en variables de entorno del servidor. La búsqueda y filtrado se hacen client-side sobre los datos cargados.

**Tech Stack:** Next.js 16.2.3, TypeScript, NextAuth 4.24.13, Tailwind CSS 4.2.2, Shopify Admin GraphQL API 2026-04, Jest + ts-jest para unit tests.

---

## Estructura de archivos

```
/
├── .env.local                              # credenciales (no se sube al repo)
├── .gitignore
├── middleware.ts                           # protección de rutas
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── package.json
├── jest.config.ts
├── jest.setup.ts
├── app/
│   ├── globals.css                        # @import "tailwindcss"
│   ├── layout.tsx                         # root layout con SessionProvider wrapper
│   ├── providers.tsx                      # SessionProvider client wrapper
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx                   # formulario de login
│   ├── (dashboard)/
│   │   ├── layout.tsx                     # sidebar + header + logout
│   │   ├── orders/
│   │   │   ├── page.tsx                   # lista de pedidos (Server Component)
│   │   │   └── [id]/
│   │   │       └── page.tsx               # detalle de pedido (Server Component)
│   │   └── inventory/
│   │       └── page.tsx                   # inventario (Server Component)
│   └── api/
│       └── auth/
│           └── [...nextauth]/
│               └── route.ts               # NextAuth handler
├── components/
│   ├── LogoutButton.tsx                   # client: signOut
│   ├── OrdersTable.tsx                    # client: tabla con búsqueda y filtros
│   └── InventoryTable.tsx                 # client: tabla con búsqueda
├── lib/
│   ├── auth.ts                            # NextAuth config + parseUsers
│   └── shopify.ts                         # cliente GraphQL + getOrders, getOrderById, getInventory
└── types/
    └── shopify.ts                         # tipos TypeScript de Shopify
```

---

## Task 1: Scaffolding del proyecto

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`
- Create: `app/globals.css`, `app/layout.tsx`
- Create: `.env.local`, `.gitignore`
- Create: `jest.config.ts`, `jest.setup.ts`

- [ ] **Step 1: Crear el proyecto Next.js**

```bash
cd /Users/ivan/Documents/seguimiento-sura-pedidos
npx create-next-app@16.2.3 . \
  --typescript \
  --no-tailwind \
  --eslint \
  --app \
  --no-src-dir \
  --import-alias "@/*"
```

Cuando pregunte "Ok to proceed?" responder `y`. No usar `--tailwind` porque instalaría v3; Tailwind v4 se instala manualmente.

- [ ] **Step 2: Instalar dependencias**

```bash
npm install next-auth@4.24.13
npm install tailwindcss@4.2.2 @tailwindcss/postcss
npm install --save-dev jest jest-environment-node ts-jest @types/jest
```

- [ ] **Step 3: Configurar PostCSS para Tailwind v4**

Reemplazar `postcss.config.mjs` con:

```js
// postcss.config.mjs
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

- [ ] **Step 4: Configurar globals.css para Tailwind v4**

Reemplazar `app/globals.css` con:

```css
@import "tailwindcss";
```

- [ ] **Step 5: Configurar Jest**

Crear `jest.config.ts`:

```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'node',
  setupFilesAfterEnv: [],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
}

export default createJestConfig(config)
```

Crear `jest.setup.ts` (vacío por ahora):

```typescript
// jest.setup.ts
```

Agregar a `package.json` en la sección `scripts`:

```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 6: Crear .env.local**

```bash
cat > .env.local << 'EOF'
SHOPIFY_SHOP_DOMAIN=sura-mx-gi.myshopify.com
SHOPIFY_ACCESS_TOKEN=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

NEXTAUTH_SECRET=cambiar_por_string_aleatorio_de_32_caracteres
NEXTAUTH_URL=http://localhost:3000

AUTH_USERS=admin:password123
EOF
```

- [ ] **Step 7: Actualizar .gitignore**

Verificar que `.gitignore` incluya estas líneas (create-next-app las agrega por defecto, confirmar):

```
.env*.local
```

- [ ] **Step 8: Verificar que la app arranca**

```bash
npm run dev
```

Abrir `http://localhost:3000`. Debe mostrar la página default de Next.js sin errores en consola.

Detener el servidor con `Ctrl+C`.

- [ ] **Step 9: Commit inicial**

```bash
git init
git add .
git commit -m "feat: scaffold Next.js 16 project with Tailwind v4 and Jest"
```

---

## Task 2: Tipos TypeScript de Shopify

**Files:**
- Create: `types/shopify.ts`
- Create: `__tests__/types.test.ts` (smoke test de tipos)

- [ ] **Step 1: Crear los tipos**

Crear `types/shopify.ts`:

```typescript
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
```

- [ ] **Step 2: Escribir smoke test de tipos**

Crear `__tests__/types.test.ts`:

```typescript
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
```

- [ ] **Step 3: Correr tests**

```bash
npm test
```

Resultado esperado: `3 tests passed`.

- [ ] **Step 4: Commit**

```bash
git add types/shopify.ts __tests__/types.test.ts
git commit -m "feat: add Shopify TypeScript types"
```

---

## Task 3: Cliente Shopify GraphQL

**Files:**
- Create: `lib/shopify.ts`
- Create: `__tests__/shopify.test.ts`

- [ ] **Step 1: Escribir tests del cliente**

Crear `__tests__/shopify.test.ts`:

```typescript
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
})
```

- [ ] **Step 2: Correr tests para verificar que fallan**

```bash
npm test -- __tests__/shopify.test.ts
```

Resultado esperado: `FAIL` — `Cannot find module '@/lib/shopify'`.

- [ ] **Step 3: Implementar lib/shopify.ts**

Crear `lib/shopify.ts`:

```typescript
import type {
  ShopifyOrdersResponse,
  ShopifyOrderDetailResponse,
  ShopifyInventoryResponse,
  InventoryRow,
  ShopifyOrder,
  ShopifyOrderDetail,
} from '@/types/shopify'

const SHOPIFY_ENDPOINT = `https://${process.env.SHOPIFY_SHOP_DOMAIN}/admin/api/2026-04/graphql.json`

export async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(SHOPIFY_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': process.env.SHOPIFY_ACCESS_TOKEN!,
    },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`Shopify API error: ${response.status} ${response.statusText}`)
  }

  const json = await response.json()
  if (json.errors) {
    throw new Error(`Shopify GraphQL error: ${json.errors[0].message}`)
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
    first: 50,
    after: after ?? null,
  })
  return {
    orders: data.orders.edges.map((e) => e.node),
    pageInfo: data.orders.pageInfo,
  }
}

export async function getOrderById(id: string): Promise<ShopifyOrderDetail | null> {
  const data = await shopifyFetch<ShopifyOrderDetailResponse>(ORDER_DETAIL_QUERY, { id })
  return data.order
}

export async function getInventory(after?: string): Promise<{
  rows: InventoryRow[]
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
}> {
  const data = await shopifyFetch<ShopifyInventoryResponse>(INVENTORY_QUERY, {
    first: 50,
    after: after ?? null,
  })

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
```

- [ ] **Step 4: Correr tests para verificar que pasan**

```bash
npm test -- __tests__/shopify.test.ts
```

Resultado esperado: `5 tests passed`.

- [ ] **Step 5: Commit**

```bash
git add lib/shopify.ts __tests__/shopify.test.ts
git commit -m "feat: add Shopify GraphQL client with getOrders, getOrderById, getInventory"
```

---

## Task 4: Autenticación con NextAuth

**Files:**
- Create: `lib/auth.ts`
- Create: `app/api/auth/[...nextauth]/route.ts`
- Create: `app/providers.tsx`
- Modify: `app/layout.tsx`
- Create: `__tests__/auth.test.ts`

- [ ] **Step 1: Escribir tests de autenticación**

Crear `__tests__/auth.test.ts`:

```typescript
import { parseUsers, createAuthorize } from '@/lib/auth'

describe('parseUsers', () => {
  it('parsea un solo usuario', () => {
    const users = parseUsers('admin:secret123')
    expect(users).toEqual({ admin: 'secret123' })
  })

  it('parsea múltiples usuarios separados por coma', () => {
    const users = parseUsers('admin:pass1,viewer:pass2')
    expect(users).toEqual({ admin: 'pass1', viewer: 'pass2' })
  })

  it('devuelve objeto vacío si el string está vacío', () => {
    const users = parseUsers('')
    expect(users).toEqual({})
  })

  it('ignora espacios alrededor de usuario y contraseña', () => {
    const users = parseUsers(' admin : pass1 ')
    expect(users).toEqual({ admin: 'pass1' })
  })
})

describe('createAuthorize', () => {
  const authorize = createAuthorize('admin:pass1,viewer:pass2')

  it('devuelve usuario cuando credenciales son correctas', async () => {
    const result = await authorize({ username: 'admin', password: 'pass1' })
    expect(result).toEqual({ id: 'admin', name: 'admin' })
  })

  it('devuelve null cuando la contraseña es incorrecta', async () => {
    const result = await authorize({ username: 'admin', password: 'wrong' })
    expect(result).toBeNull()
  })

  it('devuelve null cuando el usuario no existe', async () => {
    const result = await authorize({ username: 'unknown', password: 'pass1' })
    expect(result).toBeNull()
  })

  it('devuelve null cuando no hay credenciales', async () => {
    const result = await authorize(undefined)
    expect(result).toBeNull()
  })
})
```

- [ ] **Step 2: Correr tests para verificar que fallan**

```bash
npm test -- __tests__/auth.test.ts
```

Resultado esperado: `FAIL` — `Cannot find module '@/lib/auth'`.

- [ ] **Step 3: Implementar lib/auth.ts**

Crear `lib/auth.ts`:

```typescript
import CredentialsProvider from 'next-auth/providers/credentials'
import type { NextAuthOptions } from 'next-auth'

export function parseUsers(raw: string): Record<string, string> {
  if (!raw.trim()) return {}
  return Object.fromEntries(
    raw.split(',').map((pair) => {
      const [user, pass] = pair.split(':')
      return [user.trim(), pass.trim()]
    })
  )
}

export function createAuthorize(authUsersEnv: string) {
  const users = parseUsers(authUsersEnv)
  return async function authorize(
    credentials: Record<string, string> | undefined
  ): Promise<{ id: string; name: string } | null> {
    if (!credentials?.username || !credentials?.password) return null
    const expectedPassword = users[credentials.username]
    if (!expectedPassword || expectedPassword !== credentials.password) return null
    return { id: credentials.username, name: credentials.username }
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Usuario', type: 'text' },
        password: { label: 'Contraseña', type: 'password' },
      },
      authorize: createAuthorize(process.env.AUTH_USERS ?? ''),
    }),
  ],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
}
```

- [ ] **Step 4: Correr tests para verificar que pasan**

```bash
npm test -- __tests__/auth.test.ts
```

Resultado esperado: `8 tests passed`.

- [ ] **Step 5: Crear el route handler de NextAuth**

Crear `app/api/auth/[...nextauth]/route.ts`:

```typescript
import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
```

- [ ] **Step 6: Crear el SessionProvider wrapper**

Crear `app/providers.tsx`:

```typescript
'use client'

import { SessionProvider } from 'next-auth/react'

export default function Providers({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
```

- [ ] **Step 7: Actualizar el root layout**

Reemplazar `app/layout.tsx` con:

```typescript
import type { Metadata } from 'next'
import './globals.css'
import Providers from './providers'

export const metadata: Metadata = {
  title: 'Sura Pedidos',
  description: 'Dashboard de pedidos e inventario',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

- [ ] **Step 8: Correr todos los tests**

```bash
npm test
```

Resultado esperado: todos los tests pasan.

- [ ] **Step 9: Commit**

```bash
git add lib/auth.ts app/api/auth/__tests__/auth.test.ts app/providers.tsx app/layout.tsx
git add app/api/
git commit -m "feat: add NextAuth credentials authentication"
```

---

## Task 5: Middleware de protección de rutas

**Files:**
- Create: `middleware.ts`

- [ ] **Step 1: Crear el middleware**

Crear `middleware.ts` en la raíz del proyecto:

```typescript
export { default } from 'next-auth/middleware'

export const config = {
  matcher: ['/orders/:path*', '/inventory/:path*'],
}
```

Esto redirige automáticamente a `/login` cualquier request a `/orders` o `/inventory` si no hay sesión activa.

- [ ] **Step 2: Verificar en el navegador**

```bash
npm run dev
```

Abrir `http://localhost:3000/orders`. Debe redirigir a `http://localhost:3000/login`.

Detener el servidor con `Ctrl+C`.

- [ ] **Step 3: Commit**

```bash
git add middleware.ts
git commit -m "feat: protect dashboard routes with NextAuth middleware"
```

---

## Task 6: Página de login

**Files:**
- Create: `app/(auth)/login/page.tsx`

- [ ] **Step 1: Crear la página de login**

Crear `app/(auth)/login/page.tsx`:

```typescript
'use client'

import { signIn } from 'next-auth/react'
import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const form = e.currentTarget
    const username = (form.elements.namedItem('username') as HTMLInputElement).value
    const password = (form.elements.namedItem('password') as HTMLInputElement).value

    const result = await signIn('credentials', {
      username,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('Usuario o contraseña incorrectos')
      setLoading(false)
    } else {
      router.push('/orders')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-2 text-center text-gray-900">Sura Pedidos</h1>
        <p className="text-sm text-center text-gray-500 mb-6">Inicia sesión para continuar</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              Usuario
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              autoComplete="username"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verificar en el navegador**

```bash
npm run dev
```

Abrir `http://localhost:3000/login`. Debe mostrar el formulario de login.

Probar con credenciales correctas (`admin` / `password123` según `.env.local`) — debe redirigir a `/orders` (que por ahora mostrará 404).

Probar con credenciales incorrectas — debe mostrar "Usuario o contraseña incorrectos".

Detener el servidor con `Ctrl+C`.

- [ ] **Step 3: Commit**

```bash
git add app/
git commit -m "feat: add login page with NextAuth credentials"
```

---

## Task 7: Layout del dashboard y componente de logout

**Files:**
- Create: `app/(dashboard)/layout.tsx`
- Create: `components/LogoutButton.tsx`

- [ ] **Step 1: Crear el LogoutButton client component**

Crear `components/LogoutButton.tsx`:

```typescript
'use client'

import { signOut } from 'next-auth/react'

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="text-sm text-red-600 hover:text-red-800 hover:underline transition-colors"
    >
      Cerrar sesión
    </button>
  )
}
```

- [ ] **Step 2: Crear el layout del dashboard**

Crear `app/(dashboard)/layout.tsx`:

```typescript
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from '@/components/LogoutButton'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
        <div className="p-5 border-b border-gray-200">
          <h1 className="font-bold text-lg text-gray-900">Sura Pedidos</h1>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <Link
            href="/orders"
            className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            Pedidos
          </Link>
          <Link
            href="/inventory"
            className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            Inventario
          </Link>
        </nav>

        <div className="p-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-2 truncate">{session.user?.name}</p>
          <LogoutButton />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Crear página raíz del dashboard que redirija a /orders**

Crear `app/(dashboard)/page.tsx` (o `app/page.tsx`) para que `/` redirija a `/orders`:

Reemplazar `app/page.tsx` con:

```typescript
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/orders')
}
```

- [ ] **Step 4: Verificar en el navegador**

```bash
npm run dev
```

1. Ir a `http://localhost:3000/` → debe redirigir a `/login` (sin sesión)
2. Hacer login con `admin` / `password123`
3. Debe redirigir a `/orders` y mostrar el layout con sidebar
4. Verificar que "Cerrar sesión" funciona y vuelve al login

Detener con `Ctrl+C`.

- [ ] **Step 5: Commit**

```bash
git add app/ components/
git commit -m "feat: add dashboard layout with sidebar and logout"
```

---

## Task 8: Tabla de pedidos con búsqueda y filtros

**Files:**
- Create: `app/(dashboard)/orders/page.tsx`
- Create: `components/OrdersTable.tsx`

- [ ] **Step 1: Crear el componente client OrdersTable**

Crear `components/OrdersTable.tsx`:

```typescript
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import type { ShopifyOrder } from '@/types/shopify'

interface OrdersTableProps {
  orders: ShopifyOrder[]
  hasNextPage: boolean
  endCursor: string | null
}

const FINANCIAL_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  AUTHORIZED: 'Autorizado',
  PARTIALLY_PAID: 'Pago parcial',
  PAID: 'Pagado',
  PARTIALLY_REFUNDED: 'Reembolso parcial',
  REFUNDED: 'Reembolsado',
  VOIDED: 'Anulado',
  EXPIRED: 'Expirado',
}

const FULFILLMENT_STATUS_LABELS: Record<string, string> = {
  UNFULFILLED: 'Sin enviar',
  PARTIALLY_FULFILLED: 'Envío parcial',
  FULFILLED: 'Enviado',
  RESTOCKED: 'Reabastecido',
  PENDING_FULFILLMENT: 'Pendiente de envío',
  OPEN: 'Abierto',
  IN_PROGRESS: 'En proceso',
  ON_HOLD: 'En espera',
  SCHEDULED: 'Programado',
}

function financialBadgeClass(status: string): string {
  const map: Record<string, string> = {
    PAID: 'bg-green-100 text-green-800',
    PARTIALLY_PAID: 'bg-yellow-100 text-yellow-800',
    PENDING: 'bg-gray-100 text-gray-700',
    REFUNDED: 'bg-red-100 text-red-700',
    VOIDED: 'bg-red-100 text-red-700',
  }
  return map[status] ?? 'bg-gray-100 text-gray-700'
}

function fulfillmentBadgeClass(status: string): string {
  const map: Record<string, string> = {
    FULFILLED: 'bg-green-100 text-green-800',
    UNFULFILLED: 'bg-yellow-100 text-yellow-800',
    PARTIALLY_FULFILLED: 'bg-blue-100 text-blue-800',
  }
  return map[status] ?? 'bg-gray-100 text-gray-700'
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function customerName(order: ShopifyOrder): string {
  if (!order.customer) return '—'
  const { firstName, lastName, email } = order.customer
  if (firstName || lastName) return [firstName, lastName].filter(Boolean).join(' ')
  return email ?? '—'
}

export default function OrdersTable({ orders, hasNextPage, endCursor }: OrdersTableProps) {
  const [search, setSearch] = useState('')
  const [financialFilter, setFinancialFilter] = useState('ALL')
  const [fulfillmentFilter, setFulfillmentFilter] = useState('ALL')

  const financialStatuses = useMemo(
    () => [...new Set(orders.map((o) => o.displayFinancialStatus))].sort(),
    [orders]
  )
  const fulfillmentStatuses = useMemo(
    () => [...new Set(orders.map((o) => o.displayFulfillmentStatus))].sort(),
    [orders]
  )

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return orders.filter((order) => {
      const matchesSearch =
        !q ||
        order.name.toLowerCase().includes(q) ||
        (order.customer?.email ?? '').toLowerCase().includes(q) ||
        customerName(order).toLowerCase().includes(q)
      const matchesFinancial =
        financialFilter === 'ALL' || order.displayFinancialStatus === financialFilter
      const matchesFulfillment =
        fulfillmentFilter === 'ALL' || order.displayFulfillmentStatus === fulfillmentFilter
      return matchesSearch && matchesFinancial && matchesFulfillment
    })
  }, [orders, search, financialFilter, fulfillmentFilter])

  return (
    <div>
      {/* Controles */}
      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="text"
          placeholder="Buscar por # orden, cliente o email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-72"
        />

        <select
          value={financialFilter}
          onChange={(e) => setFinancialFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">Todos los pagos</option>
          {financialStatuses.map((s) => (
            <option key={s} value={s}>
              {FINANCIAL_STATUS_LABELS[s] ?? s}
            </option>
          ))}
        </select>

        <select
          value={fulfillmentFilter}
          onChange={(e) => setFulfillmentFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="ALL">Todos los envíos</option>
          {fulfillmentStatuses.map((s) => (
            <option key={s} value={s}>
              {FULFILLMENT_STATUS_LABELS[s] ?? s}
            </option>
          ))}
        </select>

        <span className="text-sm text-gray-500 self-center">
          {filtered.length} de {orders.length} pedidos
        </span>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Orden</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Cliente</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Productos</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Pago</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Envío</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    No se encontraron pedidos
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/orders/${encodeURIComponent(order.id)}`}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        {order.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <div>{customerName(order)}</div>
                      {order.customer?.email && (
                        <div className="text-xs text-gray-400">{order.customer.email}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {order.lineItems.edges.slice(0, 2).map(({ node }, i) => (
                        <div key={i} className="truncate max-w-xs">
                          {node.quantity}× {node.title}
                        </div>
                      ))}
                      {order.lineItems.edges.length > 2 && (
                        <div className="text-xs text-gray-400">
                          +{order.lineItems.edges.length - 2} más
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {order.totalPriceSet.shopMoney.currencyCode}{' '}
                      {Number(order.totalPriceSet.shopMoney.amount).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${financialBadgeClass(order.displayFinancialStatus)}`}
                      >
                        {FINANCIAL_STATUS_LABELS[order.displayFinancialStatus] ??
                          order.displayFinancialStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${fulfillmentBadgeClass(order.displayFulfillmentStatus)}`}
                      >
                        {FULFILLMENT_STATUS_LABELS[order.displayFulfillmentStatus] ??
                          order.displayFulfillmentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paginación */}
      {hasNextPage && endCursor && (
        <div className="mt-4 text-center">
          <Link
            href={`/orders?after=${encodeURIComponent(endCursor)}`}
            className="inline-block px-4 py-2 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cargar más pedidos →
          </Link>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Crear la página de pedidos (Server Component)**

Crear `app/(dashboard)/orders/page.tsx`:

```typescript
import { getOrders } from '@/lib/shopify'
import OrdersTable from '@/components/OrdersTable'
import Link from 'next/link'

interface OrdersPageProps {
  searchParams: Promise<{ after?: string }>
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const { after } = await searchParams

  let orders: Awaited<ReturnType<typeof getOrders>>
  let errorMessage: string | null = null

  try {
    orders = await getOrders(after)
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : 'Error al cargar pedidos'
    orders = { orders: [], pageInfo: { hasNextPage: false, endCursor: null } }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Pedidos</h2>
        <Link
          href="/orders"
          className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Actualizar
        </Link>
      </div>

      {errorMessage ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {errorMessage}
        </div>
      ) : (
        <OrdersTable
          orders={orders.orders}
          hasNextPage={orders.pageInfo.hasNextPage}
          endCursor={orders.pageInfo.endCursor}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Verificar en el navegador**

```bash
npm run dev
```

1. Hacer login y navegar a `/orders`
2. Debe mostrar la tabla con los pedidos de Shopify
3. Probar búsqueda por número de orden
4. Probar filtros de estado
5. Verificar que "Actualizar" recarga datos frescos

Detener con `Ctrl+C`.

- [ ] **Step 4: Commit**

```bash
git add app/ components/OrdersTable.tsx
git commit -m "feat: add orders list page with search and status filters"
```

---

## Task 9: Detalle de pedido

**Files:**
- Create: `app/(dashboard)/orders/[id]/page.tsx`

- [ ] **Step 1: Crear la página de detalle de pedido**

Crear `app/(dashboard)/orders/[id]/page.tsx`:

```typescript
import { getOrderById } from '@/lib/shopify'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ShopifyAddress } from '@/types/shopify'

interface OrderDetailPageProps {
  params: Promise<{ id: string }>
}

function formatMoney(amount: string, currency: string): string {
  return `${currency} ${Number(amount).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AddressBlock({ address, title }: { address: ShopifyAddress | null; title: string }) {
  if (!address) return null
  const parts = [
    address.address1,
    address.address2,
    address.city,
    address.province,
    address.country,
    address.zip,
  ].filter(Boolean)
  if (parts.length === 0) return null

  return (
    <div>
      <p className="text-xs font-medium text-gray-500 uppercase mb-1">{title}</p>
      <p className="text-sm text-gray-700">{parts.join(', ')}</p>
    </div>
  )
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params
  const shopifyId = decodeURIComponent(id)

  let order
  try {
    order = await getOrderById(shopifyId)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al cargar el pedido'
    return (
      <div>
        <Link href="/orders" className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          ← Volver a pedidos
        </Link>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {message}
        </div>
      </div>
    )
  }

  if (!order) notFound()

  const { shopMoney: total } = order.totalPriceSet
  const { shopMoney: subtotal } = order.subtotalPriceSet
  const { shopMoney: tax } = order.totalTaxSet
  const { shopMoney: discount } = order.totalDiscountsSet

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/orders" className="text-blue-600 hover:underline text-sm">
            ← Volver a pedidos
          </Link>
          <h2 className="text-xl font-semibold text-gray-900">{order.name}</h2>
        </div>
        <p className="text-sm text-gray-500">{formatDate(order.createdAt)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Estado */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs font-medium text-gray-500 uppercase mb-3">Estado</p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Pago</span>
              <span className="font-medium">{order.displayFinancialStatus}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Envío</span>
              <span className="font-medium">{order.displayFulfillmentStatus}</span>
            </div>
          </div>
        </div>

        {/* Cliente */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs font-medium text-gray-500 uppercase mb-3">Cliente</p>
          {order.customer ? (
            <div className="space-y-1 text-sm text-gray-700">
              {(order.customer.firstName || order.customer.lastName) && (
                <p className="font-medium">
                  {[order.customer.firstName, order.customer.lastName].filter(Boolean).join(' ')}
                </p>
              )}
              {order.customer.email && <p>{order.customer.email}</p>}
              {order.customer.phone && <p>{order.customer.phone}</p>}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Sin información de cliente</p>
          )}
        </div>

        {/* Direcciones */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
          <p className="text-xs font-medium text-gray-500 uppercase">Direcciones</p>
          <AddressBlock address={order.shippingAddress} title="Envío" />
          <AddressBlock address={order.billingAddress} title="Facturación" />
          {!order.shippingAddress && !order.billingAddress && (
            <p className="text-sm text-gray-400">Sin dirección registrada</p>
          )}
        </div>

        {/* Totales */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs font-medium text-gray-500 uppercase mb-3">Resumen</p>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatMoney(subtotal.amount, subtotal.currencyCode)}</span>
            </div>
            {Number(discount.amount) > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Descuentos</span>
                <span>−{formatMoney(discount.amount, discount.currencyCode)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Impuestos</span>
              <span>{formatMoney(tax.amount, tax.currencyCode)}</span>
            </div>
            <div className="flex justify-between font-semibold text-gray-900 border-t border-gray-100 pt-1 mt-1">
              <span>Total</span>
              <span>{formatMoney(total.amount, total.currencyCode)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Productos */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-700">
            Productos ({order.lineItems.edges.length})
          </p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left px-4 py-2 font-medium text-gray-600">Producto</th>
              <th className="text-left px-4 py-2 font-medium text-gray-600">Variante</th>
              <th className="text-right px-4 py-2 font-medium text-gray-600">Cant.</th>
              <th className="text-right px-4 py-2 font-medium text-gray-600">Precio</th>
            </tr>
          </thead>
          <tbody>
            {order.lineItems.edges.map(({ node }, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="px-4 py-3 text-gray-900">{node.title}</td>
                <td className="px-4 py-3 text-gray-500">{node.variant?.title ?? '—'}</td>
                <td className="px-4 py-3 text-right text-gray-700">{node.quantity}</td>
                <td className="px-4 py-3 text-right text-gray-700">
                  {node.variant
                    ? `${total.currencyCode} ${Number(node.variant.price).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Fulfillments */}
      {order.fulfillments.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
          <p className="text-xs font-medium text-gray-500 uppercase mb-3">Envíos</p>
          {order.fulfillments.map((f, i) => (
            <div key={i} className="text-sm">
              <span className="font-medium text-gray-700">Estado: </span>
              <span className="text-gray-600">{f.status}</span>
              {f.trackingInfo.map((t, j) => (
                <div key={j} className="mt-1">
                  {t.number && (
                    <span className="text-gray-600">
                      Tracking:{' '}
                      {t.url ? (
                        <a
                          href={t.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {t.number}
                        </a>
                      ) : (
                        t.number
                      )}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Nota */}
      {order.note && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-xs font-medium text-yellow-700 uppercase mb-1">Nota del pedido</p>
          <p className="text-sm text-yellow-800">{order.note}</p>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verificar en el navegador**

```bash
npm run dev
```

1. Ir a `/orders` y hacer click en cualquier número de orden
2. Debe mostrar el detalle completo con productos, cliente, totales
3. "← Volver a pedidos" debe navegar de regreso a la lista
4. Si el pedido tiene número de tracking, verificar que aparece

Detener con `Ctrl+C`.

- [ ] **Step 3: Commit**

```bash
git add app/
git commit -m "feat: add order detail page with full order information"
```

---

## Task 10: Inventario

**Files:**
- Create: `app/(dashboard)/inventory/page.tsx`
- Create: `components/InventoryTable.tsx`

- [ ] **Step 1: Crear el componente client InventoryTable**

Crear `components/InventoryTable.tsx`:

```typescript
'use client'

import { useState, useMemo } from 'react'
import type { InventoryRow } from '@/types/shopify'

interface InventoryTableProps {
  rows: InventoryRow[]
  hasNextPage: boolean
  endCursor: string | null
}

import Link from 'next/link'

export default function InventoryTable({ rows, hasNextPage, endCursor }: InventoryTableProps) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.productTitle.toLowerCase().includes(q) ||
        row.variantTitle.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q)
    )
  }, [rows, search])

  function stockClass(stock: number | null): string {
    if (stock === null) return 'text-gray-400'
    if (stock === 0) return 'text-red-600 font-semibold'
    if (stock <= 5) return 'text-yellow-600 font-medium'
    return 'text-gray-900'
  }

  function stockDisplay(stock: number | null): string {
    if (stock === null) return '—'
    return stock.toString()
  }

  return (
    <div>
      {/* Controles */}
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <input
          type="text"
          placeholder="Buscar por producto, variante o SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-80"
        />
        <span className="text-sm text-gray-500">
          {filtered.length} de {rows.length} variantes
        </span>
      </div>

      {/* Leyenda */}
      <div className="flex gap-4 mb-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-red-500" /> Sin stock
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-yellow-400" /> Stock bajo (≤5)
        </span>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Producto</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Variante</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">SKU</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Precio</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Stock</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                    No se encontraron productos
                  </td>
                </tr>
              ) : (
                filtered.map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-gray-100 ${row.stock === 0 ? 'bg-red-50' : 'hover:bg-gray-50'} transition-colors`}
                  >
                    <td className="px-4 py-3 text-gray-900 font-medium">{row.productTitle}</td>
                    <td className="px-4 py-3 text-gray-600">{row.variantTitle}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{row.sku || '—'}</td>
                    <td className="px-4 py-3 text-right text-gray-700">
                      MXN {Number(row.price).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`px-4 py-3 text-right ${stockClass(row.stock)}`}>
                      {stockDisplay(row.stock)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paginación */}
      {hasNextPage && endCursor && (
        <div className="mt-4 text-center">
          <Link
            href={`/inventory?after=${encodeURIComponent(endCursor)}`}
            className="inline-block px-4 py-2 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cargar más productos →
          </Link>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Crear la página de inventario (Server Component)**

Crear `app/(dashboard)/inventory/page.tsx`:

```typescript
import { getInventory } from '@/lib/shopify'
import InventoryTable from '@/components/InventoryTable'
import Link from 'next/link'

interface InventoryPageProps {
  searchParams: Promise<{ after?: string }>
}

export default async function InventoryPage({ searchParams }: InventoryPageProps) {
  const { after } = await searchParams

  let inventory: Awaited<ReturnType<typeof getInventory>>
  let errorMessage: string | null = null

  try {
    inventory = await getInventory(after)
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : 'Error al cargar inventario'
    inventory = { rows: [], pageInfo: { hasNextPage: false, endCursor: null } }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Inventario</h2>
        <Link
          href="/inventory"
          className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Actualizar
        </Link>
      </div>

      {errorMessage ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {errorMessage}
        </div>
      ) : (
        <InventoryTable
          rows={inventory.rows}
          hasNextPage={inventory.pageInfo.hasNextPage}
          endCursor={inventory.pageInfo.endCursor}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Correr todos los tests**

```bash
npm test
```

Resultado esperado: todos los tests pasan.

- [ ] **Step 4: Verificar en el navegador**

```bash
npm run dev
```

1. Navegar a `/inventory`
2. Debe mostrar todos los productos con sus variantes y stock
3. Variantes con stock 0 deben tener fondo rojo
4. Variantes con stock ≤ 5 deben tener el número en amarillo
5. Búsqueda debe filtrar correctamente por producto, variante y SKU
6. "Actualizar" debe traer datos frescos de Shopify

Detener con `Ctrl+C`.

- [ ] **Step 5: Commit final**

```bash
git add app/ components/InventoryTable.tsx
git commit -m "feat: add inventory page with product variants, stock indicators and search"
```

---

## Checklist final

- [ ] `npm test` — todos los tests pasan
- [ ] `npm run build` — build de producción sin errores
- [ ] Login funciona con las credenciales configuradas en `AUTH_USERS`
- [ ] Rutas `/orders` e `/inventory` redirigen a `/login` sin sesión
- [ ] Pedidos muestran todos los campos: número, cliente, productos, total, estado pago, estado envío, fecha
- [ ] Click en pedido abre el detalle completo
- [ ] Inventario muestra producto, variante, SKU, precio y stock
- [ ] Stock = 0 se muestra en rojo, stock ≤ 5 en amarillo
- [ ] Búsqueda y filtros funcionan en ambas vistas
- [ ] "Actualizar" trae datos frescos de Shopify en ambas vistas
- [ ] `SHOPIFY_ACCESS_TOKEN` no aparece en ningún response del browser (DevTools → Network)
