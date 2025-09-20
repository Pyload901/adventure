import { ProtectedRoute } from "@/components/auth/protected-route"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SalesReports } from "@/components/reports/sales-reports"
import { FiscalReports } from "@/components/reports/fiscal-reports"

export default function ReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "auditor"]}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Reportes</h1>

        <Tabs defaultValue="sales" className="space-y-4">
          <TabsList>
            <TabsTrigger value="sales">Ventas</TabsTrigger>
            <TabsTrigger value="fiscal">Fiscales</TabsTrigger>
          </TabsList>

          <TabsContent value="sales">
            <SalesReports />
          </TabsContent>

          <TabsContent value="fiscal">
            <FiscalReports />
          </TabsContent>
        </Tabs>
      </div>
    </ProtectedRoute>
  )
}
