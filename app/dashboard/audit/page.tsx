import { ProtectedRoute } from "@/components/auth/protected-route"
import { AuditLogViewer } from "@/components/audit/audit-log-viewer"

export default function AuditPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "auditor"]}>
      <AuditLogViewer />
    </ProtectedRoute>
  )
}
