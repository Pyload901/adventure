"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Eye, Search, Shield, ChevronLeft, ChevronRight } from "lucide-react"

interface AuditLog {
  id: number
  created_at: string
  action: string
  table_name?: string
  record_id?: number
  description?: string
  old_values?: string
  new_values?: string
  ip_address?: string
  user_name: string
  user_email: string
}

interface User {
  id: number
  name: string
  email: string
}

interface PaginationInfo {
  page: number
  limit: number
  total: number
  totalPages: number
}

export function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  })

  // Filters
  const [selectedAction, setSelectedAction] = useState<string>("all")
  const [selectedUser, setSelectedUser] = useState<string>("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  // Detail dialog
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  const actionTypes = [
    { value: "all", label: "Todas las acciones" },
    { value: "login", label: "Inicios de sesión" },
    { value: "logout", label: "Cierres de sesión" },
    { value: "create_sale", label: "Ventas creadas" },
    { value: "create_product", label: "Productos creados" },
    { value: "update_product", label: "Productos actualizados" },
    { value: "delete_product", label: "Productos eliminados" },
    { value: "stock_adjustment", label: "Ajustes de stock" },
    { value: "generate_dte", label: "DTE generados" },
    { value: "create_user", label: "Usuarios creados" },
    { value: "update_config", label: "Configuración actualizada" },
  ]

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [pagination.page, selectedAction, selectedUser, startDate, endDate])

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users")
      if (response.ok) {
        const data = await response.json()
        setUsers(data)
      }
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      })

      if (selectedAction !== "all") params.append("action", selectedAction)
      if (selectedUser !== "all") params.append("user_id", selectedUser)
      if (startDate) params.append("start_date", startDate)
      if (endDate) params.append("end_date", endDate)

      const response = await fetch(`/api/audit?${params}`)
      if (response.ok) {
        const data = await response.json()
        setLogs(data.logs)
        setPagination(data.pagination)
      }
    } catch (error) {
      console.error("Error fetching audit logs:", error)
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (newPage: number) => {
    setPagination((prev) => ({ ...prev, page: newPage }))
  }

  const handleViewDetail = (log: AuditLog) => {
    setSelectedLog(log)
    setShowDetail(true)
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-SV", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  const getActionBadgeVariant = (action: string) => {
    if (action.includes("create")) return "default"
    if (action.includes("update")) return "secondary"
    if (action.includes("delete")) return "destructive"
    if (action.includes("login")) return "outline"
    return "secondary"
  }

  const getActionLabel = (action: string) => {
    const actionType = actionTypes.find((type) => type.value === action)
    return actionType?.label || action
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Registro de Auditoría</h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Shield className="h-4 w-4" />
          <span>
            {pagination.total} registros | Página {pagination.page} de {pagination.totalPages}
          </span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="action-filter">Acción</Label>
              <Select value={selectedAction} onValueChange={setSelectedAction}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {actionTypes.map((action) => (
                    <SelectItem key={action.value} value={action.value}>
                      {action.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-filter">Usuario</Label>
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los usuarios</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.name}
                    </SelectItem>
                  ))}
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
              <Button onClick={fetchLogs} disabled={loading} className="w-full">
                <Search className="h-4 w-4 mr-2" />
                {loading ? "Buscando..." : "Buscar"}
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
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No se encontraron registros de auditoría</p>
              <p className="text-sm">Ajuste los filtros para ver más resultados</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha/Hora</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-sm">{formatDateTime(log.created_at)}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{log.user_name}</div>
                          <div className="text-sm text-muted-foreground">{log.user_email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getActionBadgeVariant(log.action)}>{getActionLabel(log.action)}</Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{log.description || "-"}</TableCell>
                      <TableCell className="font-mono text-sm">{log.ip_address || "-"}</TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={() => handleViewDetail(log)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Mostrando {(pagination.page - 1) * pagination.limit + 1} a{" "}
                  {Math.min(pagination.page * pagination.limit, pagination.total)} de {pagination.total} registros
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm">
                    Página {pagination.page} de {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle del Registro de Auditoría</DialogTitle>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">ID:</Label>
                  <p className="text-sm">{selectedLog.id}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Fecha/Hora:</Label>
                  <p className="text-sm">{formatDateTime(selectedLog.created_at)}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Usuario:</Label>
                  <p className="text-sm">
                    {selectedLog.user_name} ({selectedLog.user_email})
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Dirección IP:</Label>
                  <p className="text-sm font-mono">{selectedLog.ip_address || "No disponible"}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Acción:</Label>
                  <p className="text-sm">
                    <Badge variant={getActionBadgeVariant(selectedLog.action)}>
                      {getActionLabel(selectedLog.action)}
                    </Badge>
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Tabla:</Label>
                  <p className="text-sm">{selectedLog.table_name || "No especificada"}</p>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Descripción:</Label>
                <p className="text-sm mt-1">{selectedLog.description || "No disponible"}</p>
              </div>

              {selectedLog.old_values && (
                <div>
                  <Label className="text-sm font-medium">Valores Anteriores:</Label>
                  <pre className="text-xs bg-muted p-3 rounded-md mt-1 overflow-x-auto">
                    {JSON.stringify(JSON.parse(selectedLog.old_values), null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.new_values && (
                <div>
                  <Label className="text-sm font-medium">Valores Nuevos:</Label>
                  <pre className="text-xs bg-muted p-3 rounded-md mt-1 overflow-x-auto">
                    {JSON.stringify(JSON.parse(selectedLog.new_values), null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
