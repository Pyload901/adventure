import { ProtectedRoute } from "@/components/auth/protected-route"
import { POSSystem } from "@/components/pos/pos-system"

export default function POSPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "vendedor"]}>
      <POSSystem />
    </ProtectedRoute>
  )
}
