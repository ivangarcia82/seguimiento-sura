'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import type { ShopifyOrder } from '@/types/shopify'
import { formatDate } from '@/lib/format'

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
        <label htmlFor="orders-search" className="sr-only">Buscar pedidos</label>
        <input
          id="orders-search"
          type="text"
          placeholder="Buscar por # orden, cliente o email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-72"
        />

        <label htmlFor="financial-filter" className="sr-only">Filtrar por estado de pago</label>
        <select
          id="financial-filter"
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

        <label htmlFor="fulfillment-filter" className="sr-only">Filtrar por estado de envío</label>
        <select
          id="fulfillment-filter"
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

      {orders.length >= 50 && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
          Los filtros aplican sobre los {orders.length} pedidos cargados. Usa &quot;Cargar más&quot; para ver pedidos anteriores.
        </p>
      )}

      {/* Tabla */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" aria-label="Tabla de pedidos">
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
