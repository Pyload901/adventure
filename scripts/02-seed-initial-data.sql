-- Seed initial data for Adventure Works POS System

-- Insert roles
INSERT OR IGNORE INTO roles (id, name, description) VALUES
(1, 'admin', 'Administrador del sistema con acceso completo'),
(2, 'vendedor', 'Vendedor con acceso al punto de venta'),
(3, 'bodega', 'Personal de bodega con acceso a inventario'),
(4, 'auditor', 'Auditor con acceso de solo lectura a reportes');

-- Insert default admin user (password: admin123)
INSERT OR IGNORE INTO users (id, name, email, password_hash, role_id) VALUES
(1, 'Administrador', 'admin@adventureworks.com', '$2b$12$neY9qK7Cy9zLABjiVkTh8eBrqqgG/6JwLwuX.Qje1B98wQKel4HPW', 1);

-- Insert categories
INSERT OR IGNORE INTO categories (id, name, description) VALUES
(1, 'Bicicletas', 'Bicicletas de montaña, ruta y urbanas'),
(2, 'Accesorios', 'Cascos, luces, candados y otros accesorios'),
(3, 'Repuestos', 'Llantas, cadenas, frenos y componentes');

-- Insert payment methods
INSERT OR IGNORE INTO payment_methods (id, name) VALUES
(1, 'Efectivo'),
(2, 'Tarjeta'),
(3, 'Transferencia');

-- Insert sample products
INSERT OR IGNORE INTO products (id, name, sku, description, category_id, price, cost, stock, min_stock) VALUES
(1, 'Bicicleta Montaña Trek X1', 'BIKE-TREK-X1', 'Bicicleta de montaña Trek modelo X1, aro 29', 1, 850.00, 650.00, 5, 2),
(2, 'Bicicleta Ruta Specialized S2', 'BIKE-SPEC-S2', 'Bicicleta de ruta Specialized modelo S2', 1, 1200.00, 900.00, 3, 1),
(3, 'Casco Giro Aether', 'ACC-GIRO-AETHER', 'Casco de ciclismo Giro Aether, talla M', 2, 45.00, 30.00, 15, 5),
(4, 'Luz LED Delantera', 'ACC-LED-FRONT', 'Luz LED delantera recargable USB', 2, 25.00, 15.00, 20, 5),
(5, 'Cadena Shimano 11v', 'REP-CHAIN-11V', 'Cadena Shimano 11 velocidades', 3, 35.00, 25.00, 10, 3),
(6, 'Llanta Continental 29x2.2', 'REP-TIRE-29', 'Llanta Continental para montaña 29x2.2', 3, 55.00, 40.00, 8, 2);

-- Insert system configuration
INSERT OR IGNORE INTO system_config (config_key, config_value, description) VALUES
('company_name', 'Adventure Works El Salvador', 'Nombre de la empresa'),
('company_nit', '0614-123456-001-2', 'NIT de la empresa'),
('company_nrc', '123456-7', 'NRC de la empresa'),
('company_address', 'San Salvador, El Salvador', 'Dirección fiscal de la empresa'),
('company_phone', '+503 2222-3333', 'Teléfono de la empresa'),
('company_email', 'info@adventureworks.com', 'Email de la empresa'),
('tax_rate', '0.13', 'Tasa de IVA (13%)'),
('invoice_series', 'ADW', 'Serie para numeración de facturas'),
('last_invoice_number', '0', 'Último número de factura emitida'),
('simulation_mode', '1', 'Modo simulación para DTE (1=activo, 0=producción)');
