"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Save, Settings } from "lucide-react"

interface SystemConfig {
  config_key: string
  config_value: string
  description: string
}

export function SystemConfiguration() {
  const [configs, setConfigs] = useState<SystemConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchConfigs()
  }, [])

  const fetchConfigs = async () => {
    try {
      const response = await fetch("/api/config")
      if (response.ok) {
        const data = await response.json()
        setConfigs(data)
      }
    } catch (error) {
      console.error("Error fetching configs:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleConfigChange = (configKey: string, value: string) => {
    setConfigs((prev) =>
      prev.map((config) => (config.config_key === configKey ? { ...config, config_value: value } : config)),
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch("/api/config", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ configs }),
      })

      if (response.ok) {
        setSuccess("Configuración guardada exitosamente")
      } else {
        const data = await response.json()
        setError(data.error || "Error al guardar la configuración")
      }
    } catch (error) {
      setError("Error al guardar la configuración")
    } finally {
      setSaving(false)
    }
  }

  const getConfigValue = (key: string) => {
    return configs.find((config) => config.config_key === key)?.config_value || ""
  }

  const getConfigDescription = (key: string) => {
    return configs.find((config) => config.config_key === key)?.description || ""
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Configuración del Sistema</h2>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Guardando..." : "Guardar Cambios"}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Información de la Empresa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company_name">Nombre de la Empresa</Label>
              <Input
                id="company_name"
                value={getConfigValue("company_name")}
                onChange={(e) => handleConfigChange("company_name", e.target.value)}
                placeholder="Adventure Works El Salvador"
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("company_name")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_nit">NIT</Label>
              <Input
                id="company_nit"
                value={getConfigValue("company_nit")}
                onChange={(e) => handleConfigChange("company_nit", e.target.value)}
                placeholder="0614-123456-001-2"
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("company_nit")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_nrc">NRC</Label>
              <Input
                id="company_nrc"
                value={getConfigValue("company_nrc")}
                onChange={(e) => handleConfigChange("company_nrc", e.target.value)}
                placeholder="123456-7"
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("company_nrc")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company_address">Dirección</Label>
              <Textarea
                id="company_address"
                value={getConfigValue("company_address")}
                onChange={(e) => handleConfigChange("company_address", e.target.value)}
                placeholder="San Salvador, El Salvador"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("company_address")}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company_phone">Teléfono</Label>
                <Input
                  id="company_phone"
                  value={getConfigValue("company_phone")}
                  onChange={(e) => handleConfigChange("company_phone", e.target.value)}
                  placeholder="+503 2222-3333"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company_email">Email</Label>
                <Input
                  id="company_email"
                  type="email"
                  value={getConfigValue("company_email")}
                  onChange={(e) => handleConfigChange("company_email", e.target.value)}
                  placeholder="info@adventureworks.com"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tax Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Configuración Fiscal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tax_rate">Tasa de IVA</Label>
              <Input
                id="tax_rate"
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={getConfigValue("tax_rate")}
                onChange={(e) => handleConfigChange("tax_rate", e.target.value)}
                placeholder="0.13"
              />
              <p className="text-xs text-muted-foreground">Tasa de IVA como decimal (ej: 0.13 para 13%)</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="invoice_series">Serie de Facturación</Label>
              <Input
                id="invoice_series"
                value={getConfigValue("invoice_series")}
                onChange={(e) => handleConfigChange("invoice_series", e.target.value)}
                placeholder="ADW"
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("invoice_series")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="last_invoice_number">Último Número de Factura</Label>
              <Input
                id="last_invoice_number"
                type="number"
                min="0"
                value={getConfigValue("last_invoice_number")}
                onChange={(e) => handleConfigChange("last_invoice_number", e.target.value)}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground">{getConfigDescription("last_invoice_number")}</p>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="simulation_mode">Modo Simulación DTE</Label>
              <select
                id="simulation_mode"
                value={getConfigValue("simulation_mode")}
                onChange={(e) => handleConfigChange("simulation_mode", e.target.value)}
                className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
              >
                <option value="1">Activado (Simulación)</option>
                <option value="0">Desactivado (Producción)</option>
              </select>
              <p className="text-xs text-muted-foreground">
                En modo simulación, los DTE no se envían al Ministerio de Hacienda
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información del Sistema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">Operativo</div>
              <div className="text-sm text-muted-foreground">Estado del Sistema</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">SQLite</div>
              <div className="text-sm text-muted-foreground">Base de Datos</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-orange-600">Simulación</div>
              <div className="text-sm text-muted-foreground">Modo DTE</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
