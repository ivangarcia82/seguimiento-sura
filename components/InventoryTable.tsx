'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import type { InventoryRow } from '@/types/shopify'

interface InventoryTableProps {
  rows: InventoryRow[]
  hasNextPage: boolean
  endCursor: string | null
}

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
        <label htmlFor="inventory-search" className="sr-only">Buscar en inventario</label>
        <input
          id="inventory-search"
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

      {rows.length >= 50 && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
          La búsqueda aplica sobre las {rows.length} variantes cargadas. Usa &quot;Cargar más&quot; para ver más productos.
        </p>
      )}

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
          <table className="w-full text-sm" aria-label="Tabla de inventario">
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
                    key={`${row.productTitle}-${row.variantTitle}-${row.sku}`}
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
