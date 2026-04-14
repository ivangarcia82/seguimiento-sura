# Shopify Dashboard — Diseño y Especificación

**Fecha:** 2026-04-14  
**Proyecto:** seguimiento-sura-pedidos  
**Estado:** Aprobado

---

## 1. Propósito

Dashboard interno de solo lectura para que el equipo del cliente pueda consultar en tiempo real el estado de pedidos e inventario de su tienda Shopify (`sura-mx-gi.myshopify.com`). La información se obtiene directamente de la Shopify Admin GraphQL API al cargar/refrescar cada página.

---

## 2. Stack tecnológico

| Tecnología | Versión | Rol |
|---|---|---|
| Next.js | 16.2.3 | Framework principal (App Router) |
| TypeScript | latest | Tipado estático |
| NextAuth.js | 4.24.13 | Autenticación (Credentials Provider) |
| Tailwind CSS | 4.2.2 | Estilos |
| Shopify Admin GraphQL API | 2026-04 | Fuente de datos |

Sin ORM, sin base de datos, sin dependencias de cliente Shopify — fetch nativo contra el endpoint GraphQL.

---

## 3. Arquitectura

### Estructura de carpetas

```
app/
  (auth)/
    login/
      page.tsx              → Página de login
  (dashboard)/
    layout.tsx              → Layout con sidebar + header, protegido por sesión
    orders/
      page.tsx              → Lista de pedidos
      [id]/
        page.tsx            → Detalle de pedido
    inventory/
      page.tsx              → Tabla de inventario por variante
  api/
    auth/
      [...nextauth]/
        route.ts            → Handler de NextAuth
lib/
  shopify.ts                → Cliente GraphQL (fetch + headers + error handling)
  auth.ts                   → Configuración de NextAuth
middleware.ts               → Protección de rutas — redirige a /login si sin sesión
.env.local                  → Variables de entorno (nunca en repositorio)
```

### Flujo de datos

1. Usuario accede a cualquier ruta protegida → `middleware.ts` verifica sesión NextAuth
2. Sin sesión → redirige a `/login`
3. Con sesión → Server Component se renderiza, llama a `lib/shopify.ts`
4. `lib/shopify.ts` hace POST al endpoint GraphQL con el Access Token en el header
5. Datos se renderizan en el servidor y se envían al cliente como HTML
6. Al refrescar la página, el ciclo se repite obteniendo datos frescos de Shopify

Las credenciales de Shopify nunca llegan al browser.

---

## 4. Autenticación

- **Provider:** NextAuth Credentials (usuario + contraseña)
- **Usuarios:** Definidos en variable de entorno `AUTH_USERS` con formato `usuario1:pass1,usuario2:pass2`
- **Sesión:** JWT en cookie HTTP-only
- **Sin registro público:** Solo los usuarios configurados en `.env.local` pueden acceder
- **Rutas protegidas:** Todas las rutas bajo `/(dashboard)` requieren sesión activa

---

## 5. Cliente Shopify (`lib/shopify.ts`)

```
Endpoint: https://sura-mx-gi.myshopify.com/admin/api/2026-04/graphql.json
Header:   X-Shopify-Access-Token: <SHOPIFY_ACCESS_TOKEN>
Method:   POST
Body:     { query: string, variables?: object }
```

Responsabilidades:
- Construir y ejecutar queries GraphQL
- Manejar errores HTTP (401, 429, 5xx) con mensajes claros
- Manejar errores en el campo `errors` del response GraphQL
- Exportar funciones tipadas: `getOrders()`, `getOrderById(id)`, `getInventory()`

---

## 6. Pantallas

### 6.1 Login (`/login`)

- Formulario: campo usuario + campo contraseña + botón "Entrar"
- En error: mensaje "Usuario o contraseña incorrectos"
- En éxito: redirige a `/orders`
- Sin enlace de registro ni recuperación de contraseña

---

### 6.2 Pedidos (`/orders`)

**Datos mostrados por pedido:**
- Número de orden (`name`, e.g. `#1001`)
- Cliente (nombre + email)
- Productos (nombre + cantidad + precio unitario)
- Total + moneda
- Estado de pago (`displayFinancialStatus`)
- Estado de fulfillment (`displayFulfillmentStatus`)
- Fecha de creación

**Funcionalidades:**
- Tabla paginada (50 pedidos por página, paginación por cursor)
- Filtro por estado de pago y estado de fulfillment
- Búsqueda por número de orden o nombre/email de cliente (filtrado client-side sobre los datos cargados)
- Click en fila → página de detalle `/orders/[id]`
- Botón "Actualizar" → recarga la página forzando nuevo fetch

---

### 6.3 Detalle de Pedido (`/orders/[id]`)

Todos los campos disponibles del pedido:
- Información del cliente (nombre, email, teléfono)
- Dirección de envío y facturación
- Líneas de pedido con imagen, nombre, variante, cantidad y precio
- Subtotal, descuentos, impuestos, total
- Estado de pago y fulfillment
- Notas del pedido
- Historial de fulfillments (si existe)
- Botón "← Volver a pedidos"

---

### 6.4 Inventario (`/inventory`)

**Datos mostrados por variante:**
- Nombre del producto
- Título de la variante (talla, color, etc.)
- SKU
- Precio
- Stock disponible (`inventoryQuantity`)

**Funcionalidades:**
- Tabla paginada (50 variantes por página)
- Búsqueda por nombre de producto o SKU (client-side)
- Indicador visual en rojo cuando stock = 0
- Indicador visual en amarillo cuando stock ≤ 5
- Botón "Actualizar" → recarga la página

---

## 7. Queries GraphQL

### Pedidos

```graphql
query GetOrders($first: Int!, $after: String, $query: String) {
  orders(first: $first, after: $after, query: $query, sortKey: CREATED_AT, reverse: true) {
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
              variant { title price }
            }
          }
        }
      }
    }
  }
}
```

### Detalle de Pedido

```graphql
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
```

### Inventario

```graphql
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
```

---

## 8. Variables de entorno

```env
# Shopify
SHOPIFY_SHOP_DOMAIN=sura-mx-gi.myshopify.com
SHOPIFY_ACCESS_TOKEN=<admin_api_access_token>

# NextAuth
NEXTAUTH_SECRET=<random_string_32_chars>
NEXTAUTH_URL=http://localhost:3000

# Usuarios (formato: usuario:contraseña separados por coma)
AUTH_USERS=admin:password123
```

> El Access Token real se configura en el servidor de deploy. El archivo `.env.local` nunca se sube al repositorio.

---

## 9. Consideraciones de seguridad

- `.env.local` en `.gitignore` desde el inicio
- Access Token de Shopify únicamente en variables de entorno del servidor
- NextAuth con `NEXTAUTH_SECRET` fuerte (mínimo 32 caracteres)
- Middleware protege todas las rutas del dashboard
- No hay endpoints públicos que expongan datos de Shopify

---

## 10. Criterios de éxito

- [ ] Usuario puede hacer login y cerrar sesión
- [ ] Vista de pedidos muestra todos los pedidos de la tienda con sus datos completos
- [ ] Detalle de pedido muestra toda la información disponible
- [ ] Vista de inventario muestra todos los productos con sus variantes y stock
- [ ] Al refrescar cualquier página, los datos vienen directamente de Shopify
- [ ] Las credenciales de Shopify nunca son visibles en el browser
- [ ] Stock en 0 se indica visualmente en rojo
