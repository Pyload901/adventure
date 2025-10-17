This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

# Adventure Works - Documentación Técnica de la API

## Información General

**Versión:** 1.0.0  
**Base URL:** `http://localhost:3000/api`  
**Protocolo:** HTTP/HTTPS  
**Formato de Datos:** JSON  
**Codificación:** UTF-8

---

## Arquitectura y Tecnologías

### Stack Tecnológico
- **Backend:** Node.js con Next.js 15 (App Router)
- **Base de Datos:** SQLite (desarrollo) / PostgreSQL (producción)
- **Autenticación:** JWT (JSON Web Tokens) con cookies HTTP-only
- **Validación:** Validación en servidor y cliente
- **Logging:** Sistema de auditoría completo

### Principios de Diseño
- **RESTful API:** Endpoints siguiendo convenciones REST
- **Stateless:** Cada petición contiene toda la información necesaria
- **Seguridad por capas:** Autenticación + Autorización basada en roles
- **Transacciones:** Operaciones críticas envueltas en transacciones de BD
- **Auditoría:** Todas las operaciones importantes son registradas

---

## Autenticación y Autorización

### Mecanismo de Autenticación

La API utiliza **JWT (JSON Web Tokens)** almacenados en cookies HTTP-only para mantener sesiones seguras.

#### Flujo de Autenticación

1. El cliente envía credenciales a `/api/auth/login`
2. El servidor valida las credenciales contra la base de datos
3. Si son válidas, genera un JWT firmado con información del usuario
4. El token se envía al cliente en una cookie HTTP-only
5. El cliente incluye automáticamente la cookie en peticiones subsecuentes
6. El middleware valida el token en cada petición protegida

#### Estructura del JWT

\`\`\`json
{
  "userId": 1,
  "email": "admin@adventureworks.com",
  "role": "admin",
  "iat": 1694000000,
  "exp": 1694028800
}
\`\`\`

**Expiración:** 8 horas desde la emisión

### Roles y Permisos

El sistema implementa **Control de Acceso Basado en Roles (RBAC)** con cuatro roles principales:

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| **admin** | Administrador del sistema | Acceso completo a todos los módulos |
| **vendedor** | Personal de ventas | Crear ventas, ver productos, generar DTEs |
| **bodega** | Personal de inventario | Gestionar productos, ajustar stock, ver inventario |
| **auditor** | Auditor/Supervisor | Solo lectura en reportes y logs de auditoría |

### Headers de Autenticación

Después de la autenticación exitosa, el middleware agrega los siguientes headers a las peticiones:

\`\`\`
x-user-id: 1
x-user-email: admin@adventureworks.com
x-user-role: admin
\`\`\`

Estos headers son utilizados por los endpoints para validar permisos y registrar acciones.

---

## Códigos de Estado HTTP

La API utiliza los siguientes códigos de estado estándar:

| Código | Significado | Uso |
|--------|-------------|-----|
| **200** | OK | Petición exitosa |
| **201** | Created | Recurso creado exitosamente |
| **400** | Bad Request | Datos inválidos o faltantes |
| **401** | Unauthorized | No autenticado o token inválido |
| **403** | Forbidden | Autenticado pero sin permisos |
| **404** | Not Found | Recurso no encontrado |
| **500** | Internal Server Error | Error del servidor |
| **503** | Service Unavailable | Servicio temporalmente no disponible |

---

## Formato de Respuestas

### Respuesta Exitosa

\`\`\`json
{
  "success": true,
  "data": { ... },
  "message": "Operación completada exitosamente"
}
\`\`\`

### Respuesta de Error

\`\`\`json
{
  "error": "Descripción del error",
  "code": "ERROR_CODE",
  "details": { ... }
}
\`\`\`

---

## Endpoints de la API

### 1. Autenticación

#### 1.1 Iniciar Sesión

Autentica un usuario y retorna un token JWT.

**Endpoint:** `POST /api/auth/login`  
**Autenticación:** No requerida  
**Roles permitidos:** Público

**Request Body:**
\`\`\`json
{
  "email": "admin@adventureworks.com",
  "password": "admin123"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "Administrador",
    "email": "admin@adventureworks.com",
    "role": "admin"
  }
}
\`\`\`

**Errores:**
- `400`: Email o contraseña faltantes
- `401`: Credenciales inválidas
- `500`: Error interno del servidor

**Notas:**
- El token JWT se envía en una cookie HTTP-only llamada `auth-token`
- La cookie expira en 8 horas
- Se registra un log de auditoría con la IP y user agent

---

#### 1.2 Cerrar Sesión

Invalida el token JWT del usuario actual.

**Endpoint:** `POST /api/auth/logout`  
**Autenticación:** Requerida  
**Roles permitidos:** Todos

**Response (200 OK):**
\`\`\`json
{
  "success": true
}
\`\`\`

**Notas:**
- Elimina la cookie `auth-token`
- Registra un log de auditoría del cierre de sesión

---

#### 1.3 Obtener Usuario Actual

Retorna la información del usuario autenticado.

**Endpoint:** `GET /api/auth/me`  
**Autenticación:** Requerida  
**Roles permitidos:** Todos

**Response (200 OK):**
\`\`\`json
{
  "id": 1,
  "name": "Administrador",
  "email": "admin@adventureworks.com",
  "role": "admin"
}
\`\`\`

**Errores:**
- `401`: No autenticado
- `404`: Usuario no encontrado
- `503`: Base de datos no disponible

---

### 2. Gestión de Usuarios

#### 2.1 Listar Usuarios

Obtiene la lista de todos los usuarios del sistema.

**Endpoint:** `GET /api/users`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "Administrador",
    "email": "admin@adventureworks.com",
    "role": "admin",
    "active": 1,
    "created_at": "2025-01-01 10:00:00"
  },
  {
    "id": 2,
    "name": "Juan Pérez",
    "email": "juan@adventureworks.com",
    "role": "vendedor",
    "active": 1,
    "created_at": "2025-01-02 14:30:00"
  }
]
\`\`\`

**Errores:**
- `403`: Sin permisos (no es admin)

---

#### 2.2 Crear Usuario

Crea un nuevo usuario en el sistema.

**Endpoint:** `POST /api/users`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Request Body:**
\`\`\`json
{
  "name": "María González",
  "email": "maria@adventureworks.com",
  "password": "password123",
  "role_id": 2
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "id": 3
}
\`\`\`

**Errores:**
- `400`: Campos faltantes o email ya existe
- `403`: Sin permisos

**Notas:**
- La contraseña se hashea con BCrypt antes de almacenarla
- Se registra un log de auditoría de la creación

---

#### 2.3 Obtener Roles

Lista todos los roles disponibles en el sistema.

**Endpoint:** `GET /api/roles`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "admin",
    "description": "Administrador del sistema"
  },
  {
    "id": 2,
    "name": "vendedor",
    "description": "Personal de ventas"
  },
  {
    "id": 3,
    "name": "bodega",
    "description": "Personal de inventario"
  },
  {
    "id": 4,
    "name": "auditor",
    "description": "Auditor del sistema"
  }
]
\`\`\`

---

### 3. Gestión de Productos

#### 3.1 Listar Productos

Obtiene la lista de productos con filtros opcionales.

**Endpoint:** `GET /api/products`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`, `vendedor`

**Query Parameters:**
- `category` (opcional): ID de categoría para filtrar
- `search` (opcional): Búsqueda por nombre, SKU o descripción
- `active` (opcional): `true` (default) o `false` para incluir inactivos

**Ejemplo:**
\`\`\`
GET /api/products?category=1&search=bicicleta&active=true
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "Bicicleta Montaña Pro",
    "sku": "BIC-MTN-001",
    "description": "Bicicleta de montaña profesional",
    "category_id": 1,
    "category_name": "Bicicletas",
    "price": 599.99,
    "cost": 350.00,
    "stock": 15,
    "min_stock": 5,
    "active": 1,
    "created_at": "2025-01-01 10:00:00",
    "updated_at": "2025-01-15 14:30:00"
  }
]
\`\`\`

---

#### 3.2 Obtener Producto por ID

Obtiene los detalles de un producto específico.

**Endpoint:** `GET /api/products/{id}`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`, `vendedor`

**Response (200 OK):**
\`\`\`json
{
  "id": 1,
  "name": "Bicicleta Montaña Pro",
  "sku": "BIC-MTN-001",
  "description": "Bicicleta de montaña profesional",
  "category_id": 1,
  "category_name": "Bicicletas",
  "price": 599.99,
  "cost": 350.00,
  "stock": 15,
  "min_stock": 5,
  "active": 1,
  "created_at": "2025-01-01 10:00:00",
  "updated_at": "2025-01-15 14:30:00"
}
\`\`\`

**Errores:**
- `404`: Producto no encontrado

---

#### 3.3 Crear Producto

Crea un nuevo producto en el inventario.

**Endpoint:** `POST /api/products`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`

**Request Body:**
\`\`\`json
{
  "name": "Casco Deportivo",
  "sku": "ACC-CAS-001",
  "description": "Casco deportivo con certificación",
  "category_id": 2,
  "price": 45.99,
  "cost": 25.00,
  "stock": 50,
  "min_stock": 10
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "id": 15
}
\`\`\`

**Validaciones:**
- `name`, `category_id`, `price` son obligatorios
- `price` debe ser mayor a 0
- `sku` debe ser único (si se proporciona)

**Errores:**
- `400`: Datos inválidos o SKU duplicado
- `403`: Sin permisos

---

#### 3.4 Actualizar Producto

Actualiza la información de un producto existente.

**Endpoint:** `PUT /api/products/{id}`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`

**Request Body:**
\`\`\`json
{
  "name": "Casco Deportivo Premium",
  "sku": "ACC-CAS-001",
  "description": "Casco deportivo premium con certificación",
  "category_id": 2,
  "price": 49.99,
  "cost": 27.00,
  "min_stock": 15
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true
}
\`\`\`

**Notas:**
- No se puede modificar el stock directamente (usar endpoint de ajuste de stock)
- Se registra un log de auditoría con valores anteriores y nuevos

**Errores:**
- `400`: Datos inválidos o SKU duplicado
- `403`: Sin permisos
- `404`: Producto no encontrado

---

#### 3.5 Eliminar Producto

Realiza una eliminación lógica del producto (marca como inactivo).

**Endpoint:** `DELETE /api/products/{id}`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Response (200 OK):**
\`\`\`json
{
  "success": true
}
\`\`\`

**Notas:**
- No elimina físicamente el registro (soft delete)
- Preserva el historial de ventas
- Se registra un log de auditoría

**Errores:**
- `403`: Sin permisos (solo admin)
- `404`: Producto no encontrado

---

#### 3.6 Ajustar Stock de Producto

Realiza un ajuste manual del stock de un producto.

**Endpoint:** `POST /api/products/{id}/stock`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`

**Request Body:**
\`\`\`json
{
  "adjustment": 10,
  "notes": "Reabastecimiento de proveedor"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "previousStock": 15,
  "newStock": 25
}
\`\`\`

**Validaciones:**
- `adjustment` es obligatorio y no puede ser 0
- El stock resultante no puede ser negativo
- Valores positivos incrementan, negativos decrementan

**Notas:**
- Se registra el movimiento en `stock_movements`
- Se registra un log de auditoría
- Útil para correcciones, reabastecimientos o pérdidas

**Errores:**
- `400`: Ajuste inválido o stock resultante negativo
- `403`: Sin permisos
- `404`: Producto no encontrado

---

### 4. Gestión de Categorías

#### 4.1 Listar Categorías

Obtiene todas las categorías activas.

**Endpoint:** `GET /api/categories`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`, `vendedor`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "Bicicletas",
    "description": "Bicicletas de todo tipo",
    "active": 1,
    "created_at": "2025-01-01 10:00:00"
  },
  {
    "id": 2,
    "name": "Accesorios",
    "description": "Accesorios para ciclismo",
    "active": 1,
    "created_at": "2025-01-01 10:00:00"
  }
]
\`\`\`

---

#### 4.2 Crear Categoría

Crea una nueva categoría de productos.

**Endpoint:** `POST /api/categories`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Request Body:**
\`\`\`json
{
  "name": "Ropa Deportiva",
  "description": "Ropa y vestimenta para ciclismo"
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "id": 4
}
\`\`\`

**Errores:**
- `400`: Nombre faltante
- `403`: Sin permisos

---

### 5. Gestión de Ventas

#### 5.1 Listar Ventas

Obtiene el historial de ventas con paginación.

**Endpoint:** `GET /api/sales`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `auditor`

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Registros por página (default: 20)

**Ejemplo:**
\`\`\`
GET /api/sales?page=1&limit=20
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "sale_number": "ADW-000001",
    "user_id": 2,
    "user_name": "Juan Pérez",
    "customer_name": "María López",
    "customer_nit": "0614-123456-001-2",
    "customer_address": "San Salvador",
    "subtotal": 599.99,
    "discount_amount": 0.00,
    "tax_amount": 77.99,
    "total": 677.98,
    "payment_method_id": 1,
    "payment_method_name": "Efectivo",
    "payment_reference": null,
    "status": "completed",
    "created_at": "2025-01-15 14:30:00"
  }
]
\`\`\`

**Notas:**
- Los vendedores solo ven sus propias ventas
- Admin y auditor ven todas las ventas

---

#### 5.2 Obtener Venta por ID

Obtiene los detalles completos de una venta incluyendo líneas de productos.

**Endpoint:** `GET /api/sales/{id}`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `auditor`

**Response (200 OK):**
\`\`\`json
{
  "id": 1,
  "sale_number": "ADW-000001",
  "user_id": 2,
  "user_name": "Juan Pérez",
  "customer_name": "María López",
  "customer_nit": "0614-123456-001-2",
  "subtotal": 599.99,
  "discount_amount": 0.00,
  "tax_amount": 77.99,
  "total": 677.98,
  "payment_method_name": "Efectivo",
  "status": "completed",
  "created_at": "2025-01-15 14:30:00",
  "details": [
    {
      "id": 1,
      "sale_id": 1,
      "product_id": 1,
      "product_name": "Bicicleta Montaña Pro",
      "sku": "BIC-MTN-001",
      "quantity": 1,
      "unit_price": 599.99,
      "discount_percent": 0,
      "discount_amount": 0.00,
      "subtotal": 599.99
    }
  ]
}
\`\`\`

**Errores:**
- `403`: Sin permisos (vendedor intentando ver venta de otro)
- `404`: Venta no encontrada

---

#### 5.3 Crear Venta

Registra una nueva venta con actualización automática de inventario y generación de DTE.

**Endpoint:** `POST /api/sales`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`

**Request Body:**
\`\`\`json
{
  "items": [
    {
      "product_id": 1,
      "quantity": 1,
      "unit_price": 599.99,
      "discount_percent": 0,
      "discount_amount": 0
    },
    {
      "product_id": 5,
      "quantity": 2,
      "unit_price": 45.99,
      "discount_percent": 10,
      "discount_amount": 9.20
    }
  ],
  "customer": {
    "name": "María López",
    "nit": "0614-123456-001-2",
    "address": "San Salvador, El Salvador"
  },
  "payment_method_id": 1,
  "payment_reference": null,
  "discount_amount": 0
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "sale_id": 15,
  "sale_number": "ADW-000015",
  "total": 677.98
}
\`\`\`

**Proceso:**
1. Valida disponibilidad de stock para todos los productos
2. Calcula subtotales, impuestos (IVA 13%) y total
3. Genera número de venta correlativo
4. Crea registro de venta y detalles
5. Actualiza stock de productos
6. Registra movimientos de inventario
7. Genera DTE automáticamente (en background)
8. Registra log de auditoría

**Validaciones:**
- Al menos un item es requerido
- Método de pago es obligatorio
- Stock suficiente para todos los productos
- Precios y cantidades deben ser positivos

**Errores:**
- `400`: Datos inválidos o stock insuficiente
- `403`: Sin permisos
- `500`: Error en transacción (rollback automático)

**Notas:**
- La operación es transaccional (todo o nada)
- Si falla cualquier paso, se hace rollback completo
- El DTE se genera automáticamente tras crear la venta

---

### 6. Métodos de Pago

#### 6.1 Listar Métodos de Pago

Obtiene los métodos de pago activos disponibles.

**Endpoint:** `GET /api/payment-methods`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `bodega`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "Efectivo",
    "description": "Pago en efectivo",
    "active": 1
  },
  {
    "id": 2,
    "name": "Tarjeta",
    "description": "Pago con tarjeta de crédito/débito",
    "active": 1
  }
]
\`\`\`

---

### 7. Documentos Tributarios Electrónicos (DTE)

#### 7.1 Generar DTE para Venta

Genera un DTE para una venta existente (normalmente se genera automáticamente).

**Endpoint:** `POST /api/sales/{id}/dte`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`

**Response (200 OK):**
\`\`\`json
{
  "success": true,
  "dte_id": 1,
  "document_number": "DTE-000001",
  "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
\`\`\`

**Errores:**
- `400`: DTE ya existe para esta venta
- `404`: Venta no encontrada

**Notas:**
- Genera XML según normativa salvadoreña
- Simula firma digital con hash SHA-256
- Simula validación con Ministerio de Hacienda
- Estado inicial: "pending", luego "approved"

---

#### 7.2 Obtener DTE de Venta

Obtiene el DTE asociado a una venta.

**Endpoint:** `GET /api/sales/{id}/dte`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `auditor`

**Response (200 OK):**
\`\`\`json
{
  "id": 1,
  "sale_id": 1,
  "document_number": "DTE-000001",
  "document_type": "factura",
  "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "approved",
  "xml_content": "<?xml version=\"1.0\"?>...",
  "digital_signature": "sha256:abc123...",
  "issued_at": "2025-01-15 14:30:00",
  "approved_at": "2025-01-15 14:30:05"
}
\`\`\`

**Errores:**
- `404`: DTE no encontrado

---

#### 7.3 Descargar XML del DTE

Descarga el archivo XML del DTE.

**Endpoint:** `GET /api/dte/{id}/xml`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `auditor`

**Response (200 OK):**
- Content-Type: `application/xml`
- Content-Disposition: `attachment; filename="DTE_000001.xml"`
- Body: Contenido XML del DTE

**Errores:**
- `404`: DTE no encontrado

---

#### 7.4 Ver PDF del DTE

Genera y muestra el DTE en formato HTML/PDF legible.

**Endpoint:** `GET /api/dte/{id}/pdf`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `vendedor`, `auditor`

**Response (200 OK):**
- Content-Type: `text/html`
- Body: HTML formateado con la factura

**Errores:**
- `404`: DTE no encontrado

**Notas:**
- Genera representación visual de la factura
- Incluye logo de la empresa, datos fiscales, QR code
- Formato imprimible

---

### 8. Reportes

#### 8.1 Reportes de Ventas

Genera reportes de ventas con diferentes agrupaciones.

**Endpoint:** `GET /api/reports/sales`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `auditor`

**Query Parameters:**
- `type` (requerido): Tipo de reporte
  - `daily`: Ventas por día
  - `by_product`: Ventas por producto
  - `by_user`: Ventas por vendedor
- `start_date` (opcional): Fecha inicio (YYYY-MM-DD)
- `end_date` (opcional): Fecha fin (YYYY-MM-DD)

**Ejemplo - Ventas Diarias:**
\`\`\`
GET /api/reports/sales?type=daily&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "date": "2025-01-15",
    "total_sales": 5,
    "subtotal": 2500.00,
    "tax_amount": 325.00,
    "discount_amount": 50.00,
    "total": 2775.00
  },
  {
    "date": "2025-01-14",
    "total_sales": 3,
    "subtotal": 1200.00,
    "tax_amount": 156.00,
    "discount_amount": 0.00,
    "total": 1356.00
  }
]
\`\`\`

**Ejemplo - Ventas por Producto:**
\`\`\`
GET /api/reports/sales?type=by_product&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "product_name": "Bicicleta Montaña Pro",
    "sku": "BIC-MTN-001",
    "category_name": "Bicicletas",
    "total_quantity": 15,
    "total_revenue": 8999.85,
    "avg_price": 599.99
  }
]
\`\`\`

**Ejemplo - Ventas por Usuario:**
\`\`\`
GET /api/reports/sales?type=by_user&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "user_name": "Juan Pérez",
    "total_sales": 25,
    "total_revenue": 15000.00,
    "avg_sale_amount": 600.00
  }
]
\`\`\`

**Errores:**
- `400`: Tipo de reporte inválido
- `403`: Sin permisos

---

#### 8.2 Reportes Fiscales

Genera reportes relacionados con obligaciones fiscales y DTEs.

**Endpoint:** `GET /api/reports/fiscal`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `auditor`

**Query Parameters:**
- `type` (requerido): Tipo de reporte
  - `dte_summary`: Resumen de DTEs por tipo y estado
  - `tax_summary`: Resumen de impuestos cobrados
  - `dte_list`: Listado detallado de DTEs
- `start_date` (opcional): Fecha inicio
- `end_date` (opcional): Fecha fin

**Ejemplo - Resumen de DTEs:**
\`\`\`
GET /api/reports/fiscal?type=dte_summary&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "document_type": "factura",
    "status": "approved",
    "count": 45,
    "total_subtotal": 25000.00,
    "total_tax": 3250.00,
    "total_amount": 28250.00
  }
]
\`\`\`

**Ejemplo - Resumen de Impuestos:**
\`\`\`
GET /api/reports/fiscal?type=tax_summary&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "date": "2025-01-15",
    "taxable_amount": 2500.00,
    "tax_collected": 325.00,
    "transactions": 5
  }
]
\`\`\`

**Ejemplo - Listado de DTEs:**
\`\`\`
GET /api/reports/fiscal?type=dte_list&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "document_number": "DTE-000001",
    "document_type": "factura",
    "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "status": "approved",
    "issued_at": "2025-01-15 14:30:00",
    "approved_at": "2025-01-15 14:30:05",
    "sale_number": "ADW-000001",
    "customer_name": "María López",
    "customer_nit": "0614-123456-001-2",
    "total": 677.98
  }
]
\`\`\`

---

#### 8.3 Reportes de Inventario

Genera reportes sobre el estado y movimientos del inventario.

**Endpoint:** `GET /api/reports/inventory`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `bodega`, `auditor`

**Query Parameters:**
- `type` (requerido): Tipo de reporte
  - `current_stock`: Stock actual de todos los productos
  - `low_stock`: Productos con stock bajo
  - `stock_movements`: Movimientos de inventario
  - `inventory_value`: Valor del inventario por categoría
- `start_date` (opcional): Para `stock_movements`
- `end_date` (opcional): Para `stock_movements`

**Ejemplo - Stock Actual:**
\`\`\`
GET /api/reports/inventory?type=current_stock
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 1,
    "name": "Bicicleta Montaña Pro",
    "sku": "BIC-MTN-001",
    "category_name": "Bicicletas",
    "stock": 15,
    "min_stock": 5,
    "price": 599.99,
    "cost": 350.00,
    "inventory_value": 5250.00,
    "status": "Normal"
  },
  {
    "id": 8,
    "name": "Casco Deportivo",
    "sku": "ACC-CAS-001",
    "category_name": "Accesorios",
    "stock": 3,
    "min_stock": 10,
    "price": 45.99,
    "cost": 25.00,
    "inventory_value": 75.00,
    "status": "Stock Bajo"
  }
]
\`\`\`

**Ejemplo - Stock Bajo:**
\`\`\`
GET /api/reports/inventory?type=low_stock
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "id": 8,
    "name": "Casco Deportivo",
    "sku": "ACC-CAS-001",
    "category_name": "Accesorios",
    "stock": 3,
    "min_stock": 10,
    "price": 45.99
  }
]
\`\`\`

**Ejemplo - Movimientos de Stock:**
\`\`\`
GET /api/reports/inventory?type=stock_movements&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "created_at": "2025-01-15 14:30:00",
    "product_name": "Bicicleta Montaña Pro",
    "sku": "BIC-MTN-001",
    "movement_type": "sale",
    "quantity": -1,
    "previous_stock": 16,
    "new_stock": 15,
    "notes": null,
    "user_name": "Juan Pérez"
  },
  {
    "created_at": "2025-01-14 10:00:00",
    "product_name": "Casco Deportivo",
    "sku": "ACC-CAS-001",
    "movement_type": "adjustment",
    "quantity": 20,
    "previous_stock": 30,
    "new_stock": 50,
    "notes": "Reabastecimiento de proveedor",
    "user_name": "Admin"
  }
]
\`\`\`

**Ejemplo - Valor de Inventario:**
\`\`\`
GET /api/reports/inventory?type=inventory_value
\`\`\`

**Response (200 OK):**
\`\`\`json
[
  {
    "category_name": "Bicicletas",
    "product_count": 5,
    "total_units": 45,
    "inventory_value": 15750.00,
    "retail_value": 26999.55
  },
  {
    "category_name": "Accesorios",
    "product_count": 8,
    "total_units": 120,
    "inventory_value": 3000.00,
    "retail_value": 5518.80
  }
]
\`\`\`

---

### 9. Auditoría

#### 9.1 Obtener Logs de Auditoría

Obtiene el historial de acciones realizadas en el sistema.

**Endpoint:** `GET /api/audit`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`, `auditor`

**Query Parameters:**
- `page` (opcional): Número de página (default: 1)
- `limit` (opcional): Registros por página (default: 50)
- `action` (opcional): Filtrar por tipo de acción
- `user_id` (opcional): Filtrar por usuario
- `start_date` (opcional): Fecha inicio
- `end_date` (opcional): Fecha fin

**Ejemplo:**
\`\`\`
GET /api/audit?page=1&limit=50&action=create_sale&start_date=2025-01-01&end_date=2025-01-31
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "logs": [
    {
      "id": 1,
      "created_at": "2025-01-15 14:30:00",
      "action": "create_sale",
      "table_name": "sales",
      "record_id": 1,
      "description": "Created sale ADW-000001 for $677.98",
      "old_values": null,
      "new_values": null,
      "ip_address": "192.168.1.100",
      "user_name": "Juan Pérez",
      "user_email": "juan@adventureworks.com"
    },
    {
      "id": 2,
      "created_at": "2025-01-15 10:00:00",
      "action": "update_product",
      "table_name": "products",
      "record_id": 5,
      "description": "Updated product: Casco Deportivo",
      "old_values": "{\"price\":45.99}",
      "new_values": "{\"price\":49.99}",
      "ip_address": "192.168.1.50",
      "user_name": "Admin",
      "user_email": "admin@adventureworks.com"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  }
}
\`\`\`

**Tipos de Acciones Registradas:**
- `login` / `logout`: Inicio y cierre de sesión
- `create_user` / `update_user`: Gestión de usuarios
- `create_product` / `update_product` / `delete_product`: Gestión de productos
- `stock_adjustment`: Ajustes de inventario
- `create_sale`: Creación de ventas
- `create_category`: Creación de categorías
- `update_config`: Cambios en configuración

---

### 10. Configuración del Sistema

#### 10.1 Obtener Configuración

Obtiene todos los parámetros de configuración del sistema.

**Endpoint:** `GET /api/config`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Response (200 OK):**
\`\`\`json
[
  {
    "config_key": "company_name",
    "config_value": "Adventure Works",
    "description": "Nombre legal de la empresa"
  },
  {
    "config_key": "company_nit",
    "config_value": "0614-123456-001-2",
    "description": "NIT de la empresa"
  },
  {
    "config_key": "company_address",
    "config_value": "San Salvador, El Salvador",
    "description": "Dirección fiscal"
  },
  {
    "config_key": "tax_rate",
    "config_value": "0.13",
    "description": "Tasa de IVA (13%)"
  },
  {
    "config_key": "dte_simulation_mode",
    "config_value": "true",
    "description": "Modo simulación para DTEs"
  }
]
\`\`\`

---

#### 10.2 Actualizar Configuración

Actualiza uno o más parámetros de configuración.

**Endpoint:** `PUT /api/config`  
**Autenticación:** Requerida  
**Roles permitidos:** `admin`

**Request Body:**
\`\`\`json
{
  "configs": [
    {
      "config_key": "company_name",
      "config_value": "Adventure Works S.A. de C.V."
    },
    {
      "config_key": "tax_rate",
      "config_value": "0.13"
    }
  ]
}
\`\`\`

**Response (200 OK):**
\`\`\`json
{
  "success": true
}
\`\`\`

**Notas:**
- Se registra un log de auditoría por cada cambio
- Los cambios son inmediatos
- Algunos cambios pueden requerir reinicio del sistema

**Errores:**
- `400`: Datos inválidos
- `403`: Sin permisos

---

## Modelos de Datos

### Usuario (User)

\`\`\`typescript
interface User {
  id: number
  name: string
  email: string
  password_hash: string
  role_id: number
  role: string
  active: boolean
  created_at: string
  updated_at: string
}
\`\`\`

### Producto (Product)

\`\`\`typescript
interface Product {
  id: number
  name: string
  sku: string | null
  description: string | null
  category_id: number
  category_name: string
  price: number
  cost: number
  stock: number
  min_stock: number
  active: boolean
  created_at: string
  updated_at: string
}
\`\`\`

### Venta (Sale)

\`\`\`typescript
interface Sale {
  id: number
  sale_number: string
  user_id: number
  customer_name: string | null
  customer_nit: string | null
  customer_address: string | null
  subtotal: number
  discount_amount: number
  tax_amount: number
  total: number
  payment_method_id: number
  payment_reference: string | null
  status: 'completed' | 'cancelled'
  created_at: string
}
\`\`\`

### Detalle de Venta (SaleDetail)

\`\`\`typescript
interface SaleDetail {
  id: number
  sale_id: number
  product_id: number
  product_name: string
  quantity: number
  unit_price: number
  discount_percent: number
  discount_amount: number
  subtotal: number
}
\`\`\`

### DTE (Documento Tributario Electrónico)

\`\`\`typescript
interface DTE {
  id: number
  sale_id: number
  document_number: string
  document_type: 'factura' | 'credito_fiscal' | 'nota_credito'
  uuid: string
  xml_content: string
  digital_signature: string
  status: 'pending' | 'approved' | 'rejected'
  issued_at: string
  approved_at: string | null
  rejection_reason: string | null
}
\`\`\`

### Log de Auditoría (AuditLog)

\`\`\`typescript
interface AuditLog {
  id: number
  user_id: number
  action: string
  table_name: string | null
  record_id: number | null
  description: string
  old_values: string | null
  new_values: string | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
}
\`\`\`

---

## Manejo de Errores

### Estructura de Error Estándar

\`\`\`json
{
  "error": "Descripción del error en español",
  "code": "ERROR_CODE",
  "details": {
    "field": "nombre_campo",
    "message": "Detalle específico"
  }
}
\`\`\`

### Códigos de Error Comunes

| Código | Descripción |
|--------|-------------|
| `UNAUTHORIZED` | Token inválido o expirado |
| `FORBIDDEN` | Sin permisos para la operación |
| `NOT_FOUND` | Recurso no encontrado |
| `VALIDATION_ERROR` | Datos inválidos |
| `DUPLICATE_ENTRY` | Registro duplicado (ej: SKU, email) |
| `INSUFFICIENT_STOCK` | Stock insuficiente para venta |
| `TRANSACTION_ERROR` | Error en transacción de BD |
| `DTE_GENERATION_ERROR` | Error al generar DTE |

---

## Consideraciones de Seguridad

### Autenticación
- Tokens JWT firmados con algoritmo HS256
- Cookies HTTP-only para prevenir XSS
- Expiración de tokens en 8 horas
- Contraseñas hasheadas con BCrypt (10 rounds)

### Autorización
- Control de acceso basado en roles (RBAC)
- Validación de permisos en cada endpoint
- Headers de usuario agregados por middleware

### Validación
- Validación de entrada en servidor (nunca confiar en cliente)
- Sanitización de datos para prevenir SQL injection
- Límites de tamaño en requests

### Auditoría
- Registro de todas las operaciones importantes
- Almacenamiento de IP y user agent
- Valores anteriores y nuevos en actualizaciones

### CORS
- Configurado para permitir solo orígenes autorizados
- Credenciales permitidas para cookies

---

## Limitaciones y Consideraciones

### Prototipo vs Producción

Este es un **prototipo funcional** con las siguientes simulaciones:

1. **Firma Digital DTE**: Se simula con hash SHA-256 en lugar de certificado real
2. **Validación Hacienda**: Se simula localmente sin conexión real al Ministerio
3. **Base de Datos**: SQLite para desarrollo (migrar a PostgreSQL en producción)
4. **Generación PDF**: HTML simple en lugar de PDF real (usar Puppeteer en producción)

### Escalabilidad

Para producción, considerar:
- Migrar a PostgreSQL o MySQL
- Implementar caché (Redis) para sesiones y datos frecuentes
- Agregar índices en BD para consultas complejas
- Implementar rate limiting para prevenir abuso
- Usar CDN para archivos estáticos
- Implementar queue system para generación de DTEs

### Mantenimiento

- Logs de aplicación en archivos rotativos
- Backups automáticos de base de datos
- Monitoreo de performance y errores
- Documentación actualizada con cambios

---

## Ejemplos de Uso

### Flujo Completo: Crear una Venta

\`\`\`bash
# 1. Autenticarse
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "vendedor@adventureworks.com",
    "password": "password123"
  }' \
  -c cookies.txt

# 2. Obtener productos disponibles
curl -X GET http://localhost:3000/api/products?active=true \
  -b cookies.txt

# 3. Crear venta
curl -X POST http://localhost:3000/api/sales \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "items": [
      {
        "product_id": 1,
        "quantity": 1,
        "unit_price": 599.99,
        "discount_amount": 0
      }
    ],
    "customer": {
      "name": "Juan Pérez",
      "nit": "0614-123456-001-2",
      "address": "San Salvador"
    },
    "payment_method_id": 1,
    "discount_amount": 0
  }'

# 4. Descargar DTE XML
curl -X GET http://localhost:3000/api/dte/1/xml \
  -b cookies.txt \
  -o factura.xml

# 5. Ver factura PDF
curl -X GET http://localhost:3000/api/dte/1/pdf \
  -b cookies.txt \
  -o factura.html
\`\`\`

---

## Soporte y Contacto

Para soporte técnico o consultas sobre la API:

- **Documentación:** Este documento
- **Repositorio:** [GitHub URL]
- **Email:** soporte@adventureworks.com
- **Versión:** 1.0.0
- **Última actualización:** Septiembre 2025

---

## Changelog

### Versión 1.0.0 (Septiembre 2025)
- Implementación inicial del sistema
- Módulos: Autenticación, Productos, Ventas, DTE, Reportes, Auditoría
- Soporte para facturación electrónica El Salvador
- Sistema de roles y permisos
- Auditoría completa de operaciones

---

**Fin de la Documentación**
