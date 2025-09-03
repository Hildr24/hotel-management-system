const express = require('express');
const { executeQuery, getOne } = require('../db');
const { authenticateToken, requireRole } = require('../utils/middleware');

const router = express.Router();

/**
 * GET /api/dashboard/admin
 * Dashboard para administradores
 */
router.get('/admin', authenticateToken, requireRole(['administrador']), async (req, res) => {
    try {
        // Estadísticas generales
        const totalRooms = await getOne('SELECT COUNT(*) as total FROM habitaciones WHERE activa = 1');
        const availableRooms = await getOne('SELECT COUNT(*) as total FROM habitaciones WHERE estado = "disponible" AND activa = 1');
        const occupiedRooms = await getOne('SELECT COUNT(*) as total FROM habitaciones WHERE estado = "ocupada" AND activa = 1');
        const maintenanceRooms = await getOne('SELECT COUNT(*) as total FROM habitaciones WHERE estado = "mantenimiento" AND activa = 1');

        // Reservas del mes actual
        const currentMonthReservations = await getOne(
            `SELECT COUNT(*) as total FROM reservas 
             WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())`
        );

        // Ingresos del mes actual
        const currentMonthIncome = await getOne(
            `SELECT COALESCE(SUM(p.monto), 0) as total 
             FROM pagos p 
             WHERE MONTH(p.created_at) = MONTH(NOW()) AND YEAR(p.created_at) = YEAR(NOW())
             AND p.estado = 'completado'`
        );

        // Reservas pendientes
        const pendingReservations = await executeQuery(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo, u.username
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             JOIN usuarios u ON r.usuario_id = u.id
             WHERE r.estado = 'pendiente'
             ORDER BY r.created_at DESC
             LIMIT 10`
        );

        // Ingresos por mes (últimos 6 meses)
        const monthlyIncome = await executeQuery(
            `SELECT MONTH(p.created_at) as mes, YEAR(p.created_at) as año, 
                    SUM(p.monto) as total, COUNT(p.id) as transacciones
             FROM pagos p 
             WHERE p.created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
             AND p.estado = 'completado'
             GROUP BY YEAR(p.created_at), MONTH(p.created_at)
             ORDER BY año DESC, mes DESC`
        );

        res.json({
            success: true,
            data: {
                rooms: {
                    total: totalRooms.total,
                    available: availableRooms.total,
                    occupied: occupiedRooms.total,
                    maintenance: maintenanceRooms.total,
                    occupancyRate: totalRooms.total > 0 ? ((occupiedRooms.total / totalRooms.total) * 100).toFixed(1) : 0
                },
                currentMonth: {
                    reservations: currentMonthReservations.total,
                    income: currentMonthIncome.total || 0
                },
                pendingReservations,
                monthlyIncome
            }
        });

    } catch (error) {
        console.error('Error obteniendo datos del dashboard admin:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * GET /api/dashboard/cliente
 * Dashboard para clientes
 */
router.get('/cliente', authenticateToken, requireRole(['cliente']), async (req, res) => {
    try {
        const { userId } = req.user;

        // Reservas del usuario
        const userReservations = await executeQuery(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo, h.precio,
                    DATEDIFF(r.fecha_checkout, r.fecha_checkin) as noches,
                    CASE 
                        WHEN p.id IS NOT NULL THEN 'pagado' 
                        ELSE 'pendiente' 
                    END as estado_pago
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             LEFT JOIN pagos p ON r.id = p.reserva_id AND p.estado = 'completado'
             WHERE r.usuario_id = ?
             ORDER BY r.created_at DESC
             LIMIT 10`,
            [userId]
        );

        // Estadísticas del usuario
        const userStats = await getOne(
            `SELECT 
                COUNT(*) as total_reservas,
                COUNT(CASE WHEN estado = 'confirmada' THEN 1 END) as reservas_confirmadas,
                COUNT(CASE WHEN estado = 'cancelada' THEN 1 END) as reservas_canceladas,
                COALESCE(SUM(CASE WHEN p.estado = 'completado' THEN p.monto ELSE 0 END), 0) as total_gastado
             FROM reservas r
             LEFT JOIN pagos p ON r.id = p.reserva_id
             WHERE r.usuario_id = ?`,
            [userId]
        );

        // Próxima reserva
        const nextReservation = await getOne(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             WHERE r.usuario_id = ? AND r.estado = 'confirmada' AND r.fecha_checkin >= NOW()
             ORDER BY r.fecha_checkin ASC
             LIMIT 1`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                reservations: userReservations,
                stats: userStats,
                nextReservation
            }
        });

    } catch (error) {
        console.error('Error obteniendo datos del dashboard cliente:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * GET /api/dashboard/contador
 * Dashboard para contadores
 */
router.get('/contador', authenticateToken, requireRole(['contador']), async (req, res) => {
    try {
        // Resumen financiero del mes actual
        const currentMonthFinancial = await getOne(
            `SELECT 
                COUNT(p.id) as total_transacciones,
                SUM(p.monto) as ingresos_totales,
                AVG(p.monto) as pago_promedio,
                COUNT(DISTINCT p.usuario_id) as clientes_unicos
             FROM pagos p 
             WHERE MONTH(p.created_at) = MONTH(NOW()) 
             AND YEAR(p.created_at) = YEAR(NOW())
             AND p.estado = 'completado'`
        );

        // Ingresos por método de pago
        const paymentMethods = await executeQuery(
            `SELECT metodo_pago, COUNT(*) as transacciones, SUM(monto) as total
             FROM pagos 
             WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())
             AND estado = 'completado'
             GROUP BY metodo_pago`
        );

        // Ingresos diarios del mes actual
        const dailyIncome = await executeQuery(
            `SELECT DAY(created_at) as dia, SUM(monto) as total
             FROM pagos 
             WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())
             AND estado = 'completado'
             GROUP BY DAY(created_at)
             ORDER BY dia ASC`
        );

        // Top habitaciones más reservadas
        const topRooms = await executeQuery(
            `SELECT h.numero, h.tipo, COUNT(r.id) as total_reservas, SUM(p.monto) as ingresos_generados
             FROM habitaciones h
             JOIN reservas r ON h.id = r.habitacion_id
             LEFT JOIN pagos p ON r.id = p.reserva_id AND p.estado = 'completado'
             WHERE r.created_at >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
             GROUP BY h.id, h.numero, h.tipo
             ORDER BY total_reservas DESC
             LIMIT 5`
        );

        // Facturas recientes
        const recentInvoices = await executeQuery(
            `SELECT r.id as reserva_id, u.username, h.numero as habitacion_numero,
                    p.monto, p.metodo_pago, p.created_at, p.transaction_id
             FROM pagos p
             JOIN reservas r ON p.reserva_id = r.id
             JOIN usuarios u ON r.usuario_id = u.id
             JOIN habitaciones h ON r.habitacion_id = h.id
             WHERE p.estado = 'completado'
             ORDER BY p.created_at DESC
             LIMIT 10`
        );

        res.json({
            success: true,
            data: {
                currentMonth: currentMonthFinancial,
                paymentMethods,
                dailyIncome,
                topRooms,
                recentInvoices
            }
        });

    } catch (error) {
        console.error('Error obteniendo datos del dashboard contador:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

module.exports = router;