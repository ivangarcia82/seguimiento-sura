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
