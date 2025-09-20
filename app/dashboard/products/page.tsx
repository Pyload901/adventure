import { ProtectedRoute } from "@/components/auth/protected-route"
import { ProductList } from "@/components/products/product-list"

export default function ProductsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "bodega", "vendedor"]}>
      <ProductList />
    </ProtectedRoute>
  )
}
