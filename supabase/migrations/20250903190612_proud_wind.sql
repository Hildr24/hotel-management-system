-- ===========================================
-- SISTEMA DE GESTIÓN HOTELERA - BASE DE DATOS
-- ===========================================
-- Este archivo contiene la estructura completa de la base de datos
-- y datos de ejemplo para probar el sistema

-- Crear base de datos
CREATE DATABASE IF NOT EXISTS hotel_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_management;

-- ===========================================
-- TABLA DE USUARIOS
-- ===========================================
-- Almacena información de todos los usuarios del sistema
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT 'Nombre de usuario único',
    email VARCHAR(100) UNIQUE NOT NULL COMMENT 'Email del usuario',
    password VARCHAR(255) NOT NULL COMMENT 'Contraseña encriptada con bcrypt',
    role ENUM('cliente', 'administrador', 'contador') DEFAULT 'cliente' COMMENT 'Rol del usuario en el sistema',
    activo BOOLEAN DEFAULT 1 COMMENT 'Usuario activo o inactivo',
    ultimo_acceso DATETIME NULL COMMENT 'Última vez que el usuario accedió al sistema',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha de registro',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ===========================================
-- TABLA DE HABITACIONES
-- ===========================================
-- Almacena información de todas las habitaciones del hotel
CREATE TABLE habitaciones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    numero VARCHAR(10) UNIQUE NOT NULL COMMENT 'Número de la habitación',
    tipo ENUM('individual', 'doble', 'matrimonial', 'suite', 'familiar') NOT NULL COMMENT 'Tipo de habitación',
    precio DECIMAL(10,2) NOT NULL COMMENT 'Precio por noche',
    descripcion TEXT COMMENT 'Descripción detallada de la habitación',
    capacidad INT NOT NULL DEFAULT 1 COMMENT 'Número máximo de huéspedes',
    amenidades TEXT COMMENT 'Lista de amenidades separadas por comas',
    estado ENUM('disponible', 'ocupada', 'mantenimiento') DEFAULT 'disponible' COMMENT 'Estado actual de la habitación',
    activa BOOLEAN DEFAULT 1 COMMENT 'Habitación activa o eliminada',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_estado (estado),
    INDEX idx_tipo (tipo),
    INDEX idx_precio (precio)
);

-- ===========================================
-- TABLA DE RESERVAS
-- ===========================================
-- Almacena todas las reservas realizadas por los usuarios
CREATE TABLE reservas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL COMMENT 'ID del usuario que hizo la reserva',
    habitacion_id INT NOT NULL COMMENT 'ID de la habitación reservada',
    fecha_checkin DATE NOT NULL COMMENT 'Fecha de entrada',
    fecha_checkout DATE NOT NULL COMMENT 'Fecha de salida',
    huespedes INT NOT NULL DEFAULT 1 COMMENT 'Número de huéspedes',
    precio_total DECIMAL(10,2) NOT NULL COMMENT 'Precio total de la reserva',
    observaciones TEXT COMMENT 'Observaciones adicionales',
    estado ENUM('pendiente', 'confirmada', 'activa', 'completada', 'cancelada') DEFAULT 'pendiente' COMMENT 'Estado de la reserva',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (habitacion_id) REFERENCES habitaciones(id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_habitacion (habitacion_id),
    INDEX idx_fechas (fecha_checkin, fecha_checkout),
    INDEX idx_estado (estado)
);

-- ===========================================
-- TABLA DE PAGOS
-- ===========================================
-- Registra todas las transacciones de pago
CREATE TABLE pagos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    reserva_id INT NOT NULL COMMENT 'ID de la reserva pagada',
    usuario_id INT NOT NULL COMMENT 'ID del usuario que realizó el pago',
    monto DECIMAL(10,2) NOT NULL COMMENT 'Monto pagado',
    metodo_pago ENUM('tarjeta', 'pse', 'efectivo', 'transferencia') NOT NULL COMMENT 'Método de pago utilizado',
    transaction_id VARCHAR(100) UNIQUE COMMENT 'ID único de la transacción',
    estado ENUM('pendiente', 'completado', 'fallido', 'reembolsado') DEFAULT 'pendiente' COMMENT 'Estado del pago',
    datos_pago JSON COMMENT 'Datos adicionales del pago (enmascarados)',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (reserva_id) REFERENCES reservas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_reserva (reserva_id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_transaction (transaction_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (created_at)
);

-- ===========================================
-- TABLA DE RECUPERACIÓN DE CONTRASEÑAS
-- ===========================================
-- Almacena tokens temporales para recuperación de contraseñas
CREATE TABLE password_resets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL COMMENT 'ID del usuario',
    token VARCHAR(500) NOT NULL COMMENT 'Token de recuperación',
    expires_at DATETIME NOT NULL COMMENT 'Fecha de expiración del token',
    used BOOLEAN DEFAULT 0 COMMENT 'Si el token ya fue utilizado',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES usuarios(id),
    INDEX idx_token (token),
    INDEX idx_expires (expires_at),
    INDEX idx_user (user_id)
);

-- ===========================================
-- DATOS DE EJEMPLO
-- ===========================================

-- Insertar usuarios de ejemplo
-- Contraseñas: admin123, cliente123, contador123
INSERT INTO usuarios (username, email, password, role) VALUES 
('admin', 'admin@hotel.com', '$2b$10$rX7kZGBhFLaQtJ9Y8N0.3O8vEDfT9FGw1l2WcqKL.sHgJmUV4/UD2', 'administrador'),
('cliente1', 'cliente@email.com', '$2b$10$rX7kZGBhFLaQtJ9Y8N0.3O8vEDfT9FGw1l2WcqKL.sHgJmUV4/UD2', 'cliente'),
('contador', 'contador@hotel.com', '$2b$10$rX7kZGBhFLaQtJ9Y8N0.3O8vEDfT9FGw1l2WcqKL.sHgJmUV4/UD2', 'contador'),
('maria.garcia', 'maria@email.com', '$2b$10$rX7kZGBhFLaQtJ9Y8N0.3O8vEDfT9FGw1l2WcqKL.sHgJmUV4/UD2', 'cliente'),
('carlos.lopez', 'carlos@email.com', '$2b$10$rX7kZGBhFLaQtJ9Y8N0.3O8vEDfT9FGw1l2WcqKL.sHgJmUV4/UD2', 'cliente');

-- Insertar habitaciones de ejemplo
INSERT INTO habitaciones (numero, tipo, precio, descripcion, capacidad, amenidades, estado) VALUES 
('101', 'individual', 120000, 'Habitación cómoda con cama individual, ideal para viajeros de negocios', 1, 'WiFi,TV,Aire acondicionado,Baño privado', 'disponible'),
('102', 'doble', 180000, 'Habitación con dos camas individuales, perfecta para amigos o colegas', 2, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar', 'disponible'),
('201', 'matrimonial', 220000, 'Habitación romántica con cama king size y vista a la ciudad', 2, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Jacuzzi', 'ocupada'),
('202', 'suite', 350000, 'Suite de lujo con sala separada y terraza privada', 3, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Jacuzzi,Terraza,Room service', 'disponible'),
('301', 'familiar', 280000, 'Habitación espaciosa ideal para familias con niños', 4, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Sofá cama', 'disponible'),
('302', 'suite', 400000, 'Suite presidencial con todas las comodidades', 4, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Jacuzzi,Terraza,Room service,Sala de estar', 'mantenimiento'),
('103', 'doble', 180000, 'Habitación doble con vista al jardín', 2, 'WiFi,TV,Aire acondicionado,Baño privado', 'disponible'),
('203', 'matrimonial', 240000, 'Habitación matrimonial de lujo con balcón', 2, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Balcón', 'disponible'),
('104', 'individual', 130000, 'Habitación individual premium con escritorio', 1, 'WiFi,TV,Aire acondicionado,Baño privado,Escritorio', 'disponible'),
('204', 'familiar', 300000, 'Suite familiar con cocina americana', 5, 'WiFi,TV,Aire acondicionado,Baño privado,Mini bar,Cocina,Sofá cama', 'disponible');

-- Insertar reservas de ejemplo
INSERT INTO reservas (usuario_id, habitacion_id, fecha_checkin, fecha_checkout, huespedes, precio_total, estado) VALUES 
(2, 3, '2025-01-15', '2025-01-18', 2, 660000, 'confirmada'),  -- cliente1 reserva habitación 201
(4, 1, '2025-01-20', '2025-01-22', 1, 240000, 'pendiente'),   -- maria.garcia reserva habitación 101
(5, 5, '2025-01-25', '2025-01-28', 4, 840000, 'confirmada'),  -- carlos.lopez reserva habitación 301
(2, 4, '2025-02-01', '2025-02-05', 2, 1400000, 'pendiente');  -- cliente1 reserva suite 202

-- Insertar pagos de ejemplo
INSERT INTO pagos (reserva_id, usuario_id, monto, metodo_pago, transaction_id, estado, datos_pago) VALUES 
(1, 2, 660000, 'tarjeta', 'TXN-1704123456789-ABCDEF123', 'completado', '{"numero_tarjeta_masked": "**** **** **** 1234", "titular": "Cliente Uno"}'),
(3, 5, 840000, 'pse', 'PSE-1704234567890-GHIJKL456', 'completado', '{"banco": "Bancolombia", "tipo_documento": "CC", "documento": "********567"}');

-- ===========================================
-- ÍNDICES ADICIONALES PARA OPTIMIZACIÓN
-- ===========================================

-- Índice compuesto para búsquedas de disponibilidad
CREATE INDEX idx_habitaciones_disponibilidad ON habitaciones(estado, activa, tipo);

-- Índice compuesto para consultas de reservas por fechas
CREATE INDEX idx_reservas_fechas_estado ON reservas(fecha_checkin, fecha_checkout, estado);

-- Índice para pagos por fecha y estado
CREATE INDEX idx_pagos_fecha_estado ON pagos(created_at, estado);

-- ===========================================
-- VISTAS PARA CONSULTAS FRECUENTES
-- ===========================================

-- Vista de habitaciones disponibles con información completa
CREATE VIEW vista_habitaciones_disponibles AS
SELECT 
    h.id,
    h.numero,
    h.tipo,
    h.precio,
    h.descripcion,
    h.capacidad,
    h.amenidades,
    h.estado,
    COUNT(r.id) as total_reservas_historicas,
    COALESCE(AVG(CASE WHEN p.estado = 'completado' THEN p.monto END), 0) as ingreso_promedio
FROM habitaciones h
LEFT JOIN reservas r ON h.id = r.habitacion_id
LEFT JOIN pagos p ON r.id = p.reserva_id
WHERE h.activa = 1
GROUP BY h.id, h.numero, h.tipo, h.precio, h.descripcion, h.capacidad, h.amenidades, h.estado;

-- Vista de estadísticas de reservas por mes
CREATE VIEW vista_estadisticas_mensuales AS
SELECT 
    YEAR(r.created_at) as año,
    MONTH(r.created_at) as mes,
    COUNT(*) as total_reservas,
    COUNT(CASE WHEN r.estado = 'confirmada' THEN 1 END) as reservas_confirmadas,
    COUNT(CASE WHEN r.estado = 'cancelada' THEN 1 END) as reservas_canceladas,
    COALESCE(SUM(p.monto), 0) as ingresos_mes,
    COUNT(DISTINCT r.usuario_id) as clientes_unicos
FROM reservas r
LEFT JOIN pagos p ON r.id = p.reserva_id AND p.estado = 'completado'
GROUP BY YEAR(r.created_at), MONTH(r.created_at)
ORDER BY año DESC, mes DESC;

-- ===========================================
-- PROCEDIMIENTOS ALMACENADOS ÚTILES
-- ===========================================

DELIMITER //

-- Procedimiento para verificar disponibilidad de habitación
CREATE PROCEDURE VerificarDisponibilidad(
    IN habitacion_id INT,
    IN fecha_inicio DATE,
    IN fecha_fin DATE
)
BEGIN
    SELECT 
        h.id,
        h.numero,
        h.tipo,
        h.precio,
        h.estado,
        CASE 
            WHEN h.estado != 'disponible' THEN 'No disponible - en mantenimiento o ocupada'
            WHEN EXISTS (
                SELECT 1 FROM reservas r 
                WHERE r.habitacion_id = habitacion_id 
                AND r.estado IN ('confirmada', 'activa')
                AND (
                    (r.fecha_checkin <= fecha_inicio AND r.fecha_checkout > fecha_inicio) OR
                    (r.fecha_checkin < fecha_fin AND r.fecha_checkout >= fecha_fin) OR
                    (r.fecha_checkin >= fecha_inicio AND r.fecha_checkout <= fecha_fin)
                )
            ) THEN 'No disponible - ya reservada'
            ELSE 'Disponible'
        END as disponibilidad_estado
    FROM habitaciones h
    WHERE h.id = habitacion_id AND h.activa = 1;
END //

DELIMITER ;

-- ===========================================
-- TRIGGERS PARA AUDITORÍA Y LÓGICA DE NEGOCIO
-- ===========================================

DELIMITER //

-- Trigger para actualizar estado de habitación al confirmar reserva
CREATE TRIGGER after_reserva_confirmada
AFTER UPDATE ON reservas
FOR EACH ROW
BEGIN
    -- Si la reserva se confirma y es para hoy, marcar habitación como ocupada
    IF NEW.estado = 'confirmada' AND OLD.estado = 'pendiente' AND NEW.fecha_checkin = CURDATE() THEN
        UPDATE habitaciones SET estado = 'ocupada' WHERE id = NEW.habitacion_id;
    END IF;
    
    -- Si la reserva se completa o cancela, liberar habitación
    IF NEW.estado IN ('completada', 'cancelada') AND OLD.estado IN ('confirmada', 'activa') THEN
        UPDATE habitaciones SET estado = 'disponible' WHERE id = NEW.habitacion_id;
    END IF;
END //

DELIMITER ;

-- ===========================================
-- CONSULTAS DE EJEMPLO PARA TESTING
-- ===========================================

-- Usuarios registrados
-- SELECT * FROM usuarios;

-- Habitaciones disponibles
-- SELECT * FROM vista_habitaciones_disponibles WHERE estado = 'disponible';

-- Reservas del mes actual
-- SELECT * FROM reservas WHERE MONTH(created_at) = MONTH(NOW());

-- Ingresos por método de pago
-- SELECT metodo_pago, SUM(monto) as total FROM pagos WHERE estado = 'completado' GROUP BY metodo_pago;

-- Ocupación por tipo de habitación
-- SELECT tipo, COUNT(*) as total, 
--        SUM(CASE WHEN estado = 'ocupada' THEN 1 ELSE 0 END) as ocupadas
-- FROM habitaciones WHERE activa = 1 GROUP BY tipo;

COMMIT;