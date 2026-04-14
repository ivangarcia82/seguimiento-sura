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
