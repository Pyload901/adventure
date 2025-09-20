"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Download, FileText } from "lucide-react"

interface FiscalReportData {
  document_type?: string
  status?: string
  count?: number
  total_subtotal?: number
  total_tax?: number
  total_amount?: number
  date?: string
  taxable_amount?: number
  tax_collected?: number
  transactions?: number
  document_number?: string
  uuid?: string
  issued_at?: string
  approved_at?: string
  sale_number?: string
  customer_name?: string
  customer_nit?: string
  total?: number
}

export function FiscalReports() {
  const [reportType, setReportType] = useState("dte_summary")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [data, setData] = useState<FiscalReportData[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Set default dates (current month)
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    setStartDate(start.toISOString().split("T")[0])
    setEndDate(end.toISOString().split("T")[0])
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

      const response = await fetch(`/api/reports/fiscal?${params}`)
      if (response.ok) {
        const reportData = await response.json()
        setData(reportData)
      }
    } catch (error) {
      console.error("Error fetching fiscal report:", error)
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
    return new Date(dateString).toLocaleDateString("es-SV", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-SV", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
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
    a.download = `fiscal-report-${reportType}-${startDate}-${endDate}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const renderTable = () => {
    if (data.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No hay datos para mostrar</p>
          <p className="text-sm">Seleccione un rango de fechas y genere el reporte</p>
        </div>
      )
    }

    switch (reportType) {
      case "dte_summary":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo de Documento</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Cantidad</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>IVA</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Badge variant="outline">
                      {row.document_type === "CCF" ? "Crédito Fiscal" : "Factura Consumidor"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === "approved" ? "default" : "destructive"}>
                      {row.status === "approved" ? "Aprobado" : "Rechazado"}
                    </Badge>
                  </TableCell>
                  <TableCell>{row.count}</TableCell>
                  <TableCell>{formatCurrency(row.total_subtotal!)}</TableCell>
                  <TableCell>{formatCurrency(row.total_tax!)}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(row.total_amount!)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )

      case "tax_summary":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Transacciones</TableHead>
                <TableHead>Base Gravable</TableHead>
                <TableHead>IVA Cobrado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>{formatDate(row.date!)}</TableCell>
                  <TableCell>{row.transactions}</TableCell>
                  <TableCell>{formatCurrency(row.taxable_amount!)}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(row.tax_collected!)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )

      case "dte_list":
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No. Documento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Emisión</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={index}>
                  <TableCell className="font-mono text-sm">{row.document_number}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{row.document_type === "CCF" ? "CCF" : "FCF"}</Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{row.customer_name || "Consumidor Final"}</div>
                      {row.customer_nit && <div className="text-sm text-muted-foreground">{row.customer_nit}</div>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === "approved" ? "default" : "destructive"}>
                      {row.status === "approved" ? "Aprobado" : "Rechazado"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDateTime(row.issued_at!)}</TableCell>
                  <TableCell>{formatCurrency(row.total!)}</TableCell>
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
        <h2 className="text-2xl font-bold">Reportes Fiscales</h2>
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
                  <SelectItem value="dte_summary">Resumen DTE</SelectItem>
                  <SelectItem value="tax_summary">Resumen de Impuestos</SelectItem>
                  <SelectItem value="dte_list">Listado de DTE</SelectItem>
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
