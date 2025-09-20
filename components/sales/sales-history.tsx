"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { InvoiceViewer } from "@/components/invoices/invoice-viewer"
import { Search, Eye, Download, FileText, Code, Calendar, DollarSign, User } from "lucide-react"

interface Sale {
  id: number
  sale_number: string
  customer_name?: string
  customer_nit?: string
  total: number
  created_at: string
  user_name: string
  payment_method_name: string
  status: string
}

interface DTE {
  id: number
  document_number: string
  document_type: string
  uuid: string
  status: string
  issued_at: string
}

export function SalesHistory() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [dteStatuses, setDteStatuses] = useState<Record<number, DTE | null>>({})

  useEffect(() => {
    fetchSales()
  }, [])

  const fetchSales = async () => {
    try {
      const response = await fetch("/api/sales")
      if (response.ok) {
        const data = await response.json()
        setSales(data)

        // Fetch DTE status for each sale
        for (const sale of data) {
          fetchDTEStatus(sale.id)
        }
      }
    } catch (error) {
      console.error("Error fetching sales:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDTEStatus = async (saleId: number) => {
    try {
      const response = await fetch(`/api/sales/${saleId}/dte`)
      if (response.ok) {
        const dte = await response.json()
        setDteStatuses((prev) => ({ ...prev, [saleId]: dte }))
      } else {
        setDteStatuses((prev) => ({ ...prev, [saleId]: null }))
      }
    } catch (error) {
      console.error(`Error fetching DTE for sale ${saleId}:`, error)
      setDteStatuses((prev) => ({ ...prev, [saleId]: null }))
    }
  }

  const downloadDTEXML = (dteId: number, documentNumber: string) => {
    window.open(`/api/dte/${dteId}/xml`, "_blank")
  }

  const viewDTEPDF = (dteId: number) => {
    window.open(`/api/dte/${dteId}/pdf`, "_blank")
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
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const filteredSales = sales.filter(
    (sale) =>
      sale.sale_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.user_name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Total Ventas</p>
                <p className="text-2xl font-bold">{sales.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Monto Total</p>
                <p className="text-2xl font-bold">{formatCurrency(sales.reduce((sum, sale) => sum + sale.total, 0))}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Code className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">DTEs Generados</p>
                <p className="text-2xl font-bold">{Object.values(dteStatuses).filter((dte) => dte !== null).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Hoy</p>
                <p className="text-2xl font-bold">
                  {
                    sales.filter((sale) => new Date(sale.created_at).toDateString() === new Date().toDateString())
                      .length
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Ventas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2 mb-4">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por número de venta, cliente o vendedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Vendedor</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>DTE</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSales.map((sale) => {
                  const dte = dteStatuses[sale.id]
                  return (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">{sale.sale_number}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{sale.customer_name || "Consumidor Final"}</div>
                          {sale.customer_nit && (
                            <div className="text-sm text-muted-foreground">NIT: {sale.customer_nit}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{sale.user_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(sale.total)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatDate(sale.created_at)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {dte ? (
                          <div className="space-y-1">
                            <Badge variant={dte.status === "approved" ? "default" : "destructive"} className="text-xs">
                              {dte.status === "approved" ? "Aprobado" : "Rechazado"}
                            </Badge>
                            <div className="text-xs text-muted-foreground">{dte.document_number}</div>
                          </div>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Sin DTE
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" onClick={() => setSelectedSale(sale)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Detalle de Venta - {sale.sale_number}</DialogTitle>
                              </DialogHeader>
                              {selectedSale && <InvoiceViewer sale={selectedSale} />}
                            </DialogContent>
                          </Dialog>

                          {dte && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => viewDTEPDF(dte.id)}
                                title="Ver Factura PDF"
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadDTEXML(dte.id, dte.document_number)}
                                title="Descargar XML del DTE"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {filteredSales.length === 0 && (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                {searchTerm ? "No se encontraron ventas" : "No hay ventas registradas"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
