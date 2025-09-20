"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { FileText, Code, Eye } from "lucide-react"

interface Sale {
  id: number
  sale_number: string
  customer_name?: string
  customer_nit?: string
  total: number
  created_at: string
  user_name: string
  payment_method_name: string
}

interface DTE {
  id: number
  document_number: string
  document_type: string
  uuid: string
  status: string
  issued_at: string
  approved_at?: string
}

interface InvoiceViewerProps {
  sale: Sale
}

export function InvoiceViewer({ sale }: InvoiceViewerProps) {
  const [dte, setDte] = useState<DTE | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    fetchDTE()
  }, [sale.id])

  const fetchDTE = async () => {
    try {
      const response = await fetch(`/api/sales/${sale.id}/dte`)
      if (response.ok) {
        const data = await response.json()
        setDte(data)
      } else if (response.status === 404) {
        setDte(null)
      }
    } catch (error) {
      console.error("Error fetching DTE:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateDTE = async () => {
    setGenerating(true)
    setError("")

    try {
      const response = await fetch(`/api/sales/${sale.id}/dte`, {
        method: "POST",
      })

      if (response.ok) {
        await fetchDTE()
      } else {
        const data = await response.json()
        setError(data.error || "Error al generar DTE")
      }
    } catch (error) {
      setError("Error al generar DTE")
    } finally {
      setGenerating(false)
    }
  }

  const downloadXML = () => {
    if (dte) {
      window.open(`/api/dte/${dte.id}/xml`, "_blank")
    }
  }

  const viewPDF = () => {
    if (dte) {
      window.open(`/api/dte/${dte.id}/pdf`, "_blank")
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
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Información de la Venta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <strong>Número de Venta:</strong> {sale.sale_number}
            </div>
            <div>
              <strong>Total:</strong> {formatCurrency(sale.total)}
            </div>
            <div>
              <strong>Fecha:</strong> {formatDate(sale.created_at)}
            </div>
            <div>
              <strong>Vendedor:</strong> {sale.user_name}
            </div>
            <div>
              <strong>Cliente:</strong> {sale.customer_name || "Consumidor Final"}
            </div>
            <div>
              <strong>Método de Pago:</strong> {sale.payment_method_name}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {dte ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Documento Tributario Electrónico (DTE)
              <Badge variant={dte.status === "approved" ? "default" : "destructive"}>
                {dte.status === "approved" ? "Aprobado" : "Rechazado"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>Número de Documento:</strong> {dte.document_number}
              </div>
              <div>
                <strong>Tipo:</strong> {dte.document_type === "CCF" ? "Crédito Fiscal" : "Factura Consumidor Final"}
              </div>
              <div>
                <strong>UUID:</strong> {dte.uuid}
              </div>
              <div>
                <strong>Fecha de Emisión:</strong> {formatDate(dte.issued_at)}
              </div>
              {dte.approved_at && (
                <div className="col-span-2">
                  <strong>Fecha de Aprobación:</strong> {formatDate(dte.approved_at)}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button onClick={viewPDF} variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                Ver Factura
              </Button>
              <Button onClick={downloadXML} variant="outline">
                <Code className="h-4 w-4 mr-2" />
                Descargar XML
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Documento Tributario Electrónico (DTE)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No se ha generado el DTE para esta venta</p>
              <Button onClick={generateDTE} disabled={generating}>
                {generating ? "Generando..." : "Generar DTE"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
