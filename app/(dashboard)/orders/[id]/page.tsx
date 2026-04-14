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
