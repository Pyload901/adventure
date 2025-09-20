import { ProtectedRoute } from "@/components/auth/protected-route"
import { SystemConfiguration } from "@/components/admin/system-configuration"

export default function SettingsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <SystemConfiguration />
    </ProtectedRoute>
  )
}
