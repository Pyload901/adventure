import { ProtectedRoute } from "@/components/auth/protected-route"
import { SalesHistory } from "@/components/sales/sales-history"

export default function SalesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "vendedor", "auditor"]}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Ventas</h1>
        <SalesHistory />
      </div>
    </ProtectedRoute>
  )
}
