"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, TrendingUp } from "lucide-react"

interface SalesReportData {
  date?: string
  product_name?: string
  user_name?: string
  total_sales?: number
  total_quantity?: number
  total_revenue?: number
  subtotal?: number
  tax_amount?: number
  total?: number
}

export function SalesReports() {
  const [reportType, setReportType] = useState("daily")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [data, setData] = useState<SalesReportData[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Set default dates (last 30 days)
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 30)

    setEndDate(end.toISOString().split("T")[0])
    setStartDate(start.toISOString().split("T")[0])
  }, [])

  const fetchReport = async () => {
    if (!startDate || !endDate) return

    setLoading(true)
    try {
      const params = new URLSearchParams({
        type: reportType,
        start_date: startDate,
        end_date: endDate,
      })

      const response = await fetch(`/api/reports/sales?${params}`)
      if (response.ok) {
        const reportData = await response.json()
        setData(reportData)
      }
    } catch (error) {
      console.error("Error fetching sales report:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-SV", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-SV")
  }

  const exportToCSV = () => {
    if (data.length === 0) return

    const headers = Object.keys(data[0]).join(",")
    const rows = data.map((row) => Object.values(row).join(",")).join("\n")
    const csv = `${headers}\n${rows}`

    const blob = new Blob([csv], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `sales-report-${reportType}-${startDate}-${endDate}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const renderTable = () => {
    if (data.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No hay datos para mostrar</p>
          <p className="text-sm">Seleccione un rango de fechas y genere el reporte</p>
        </div>
      )
    }

    switch (reportType) {
      case "daily":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Ventas</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>IVA</TableHead>
                <TableHead>Descuentos</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>{formatDate(row.date!)}</TableCell>
                  <TableCell>{row.total_sales}</TableCell>
                  <TableCell>{formatCurrency(row.subtotal!)}</TableCell>
                  <TableCell>{formatCurrency(row.tax_amount!)}</TableCell>
                  <TableCell>{formatCurrency(row.total_revenue! - row.total!)}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(row.total!)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )

      case "by_product":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Cantidad</TableHead>
                <TableHead>Ingresos</TableHead>
                <TableHead>Precio Promedio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{row.product_name}</TableCell>
                  <TableCell>{(row as any).sku || "-"}</TableCell>
                  <TableCell>{(row as any).category_name}</TableCell>
                  <TableCell>{row.total_quantity}</TableCell>
                  <TableCell>{formatCurrency(row.total_revenue!)}</TableCell>
                  <TableCell>{formatCurrency((row as any).avg_price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )

      case "by_user":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead>Ventas</TableHead>
                <TableHead>Ingresos Totales</TableHead>
                <TableHead>Venta Promedio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{row.user_name}</TableCell>
                  <TableCell>{row.total_sales}</TableCell>
                  <TableCell>{formatCurrency(row.total_revenue!)}</TableCell>
                  <TableCell>{formatCurrency((row as any).avg_sale_amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Reportes de Ventas</h2>
        <Button onClick={exportToCSV} disabled={data.length === 0} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="report-type">Tipo de Reporte</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Ventas Diarias</SelectItem>
                  <SelectItem value="by_product">Por Producto</SelectItem>
                  <SelectItem value="by_user">Por Vendedor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="start-date">Fecha Inicio</Label>
              <Input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end-date">Fecha Fin</Label>
              <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>

            <div className="flex items-end">
              <Button onClick={fetchReport} disabled={loading} className="w-full">
                {loading ? "Generando..." : "Generar Reporte"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            renderTable()
          )}
        </CardContent>
      </Card>
    </div>
  )
}
