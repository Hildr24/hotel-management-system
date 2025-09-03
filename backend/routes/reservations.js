const express = require('express');
const { executeQuery, getOne, insertAndGetId } = require('../db');
const { authenticateToken, requireRole } = require('../utils/middleware');

const router = express.Router();

/**
 * GET /api/reservations
 * Obtener reservas según rol del usuario
 */
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { role, userId } = req.user;
        const { estado, fecha_desde, fecha_hasta } = req.query;

        let query = `
            SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo, 
                   u.username, u.email,
                   DATEDIFF(r.fecha_checkout, r.fecha_checkin) as noches,
                   (DATEDIFF(r.fecha_checkout, r.fecha_checkin) * h.precio) as total_calculado
            FROM reservas r
            JOIN habitaciones h ON r.habitacion_id = h.id
            JOIN usuarios u ON r.usuario_id = u.id
            WHERE 1=1
        `;
        const params = [];

        // Filtrar por rol
        if (role === 'cliente') {
            query += ' AND r.usuario_id = ?';
            params.push(userId);
        }

        // Filtros opcionales
        if (estado) {
            query += ' AND r.estado = ?';
            params.push(estado);
        }

        if (fecha_desde) {
            query += ' AND r.fecha_checkin >= ?';
            params.push(fecha_desde);
        }

        if (fecha_hasta) {
            query += ' AND r.fecha_checkout <= ?';
            params.push(fecha_hasta);
        }

        query += ' ORDER BY r.created_at DESC';

        const reservations = await executeQuery(query, params);

        res.json({
            success: true,
            message: 'Reservas obtenidas exitosamente',
            data: reservations
        });

    } catch (error) {
        console.error('Error obteniendo reservas:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * POST /api/reservations
 * Crear nueva reserva
 */
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { habitacion_id, fecha_checkin, fecha_checkout, huespedes, observaciones } = req.body;
        const { userId } = req.user;

        // Validaciones básicas
        if (!habitacion_id || !fecha_checkin || !fecha_checkout || !huespedes) {
            return res.status(400).json({
                success: false,
                message: 'Habitación, fechas y número de huéspedes son requeridos'
            });
        }

        // Validar fechas
        const checkin = new Date(fecha_checkin);
        const checkout = new Date(fecha_checkout);
        const now = new Date();

        if (checkin >= checkout) {
            return res.status(400).json({
                success: false,
                message: 'La fecha de checkout debe ser posterior al checkin'
            });
        }

        if (checkin < now) {
            return res.status(400).json({
                success: false,
                message: 'La fecha de checkin no puede ser en el pasado'
            });
        }

        // Verificar que la habitación existe y está disponible
        const room = await getOne(
            'SELECT * FROM habitaciones WHERE id = ? AND estado = "disponible" AND activa = 1',
            [habitacion_id]
        );

        if (!room) {
            return res.status(400).json({
                success: false,
                message: 'Habitación no disponible'
            });
        }

        // Verificar capacidad
        if (huespedes > room.capacidad) {
            return res.status(400).json({
                success: false,
                message: `La habitación solo tiene capacidad para ${room.capacidad} personas`
            });
        }

        // Verificar disponibilidad en las fechas seleccionadas
        const conflictingReservation = await getOne(
            `SELECT id FROM reservas 
             WHERE habitacion_id = ? 
             AND estado IN ('confirmada', 'activa')
             AND (
                 (fecha_checkin <= ? AND fecha_checkout > ?) OR
                 (fecha_checkin < ? AND fecha_checkout >= ?) OR
                 (fecha_checkin >= ? AND fecha_checkout <= ?)
             )`,
            [habitacion_id, fecha_checkin, fecha_checkin, fecha_checkout, fecha_checkout, fecha_checkin, fecha_checkout]
        );

        if (conflictingReservation) {
            return res.status(400).json({
                success: false,
                message: 'La habitación no está disponible en las fechas seleccionadas'
            });
        }

        // Calcular precio total
        const nights = Math.ceil((checkout - checkin) / (1000 * 60 * 60 * 24));
        const totalPrice = nights * room.precio;

        // Crear reserva
        const reservationId = await insertAndGetId(
            `INSERT INTO reservas (usuario_id, habitacion_id, fecha_checkin, fecha_checkout, 
                                 huespedes, precio_total, observaciones, estado, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente', NOW())`,
            [userId, habitacion_id, fecha_checkin, fecha_checkout, huespedes, totalPrice, observaciones || '']
        );

        // Obtener la reserva completa
        const newReservation = await getOne(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             WHERE r.id = ?`,
            [reservationId]
        );

        res.status(201).json({
            success: true,
            message: 'Reserva creada exitosamente',
            data: newReservation
        });

    } catch (error) {
        console.error('Error creando reserva:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * PUT /api/reservations/:id/cancel
 * Cancelar reserva
 */
router.put('/:id/cancel', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, role } = req.user;

        // Obtener reserva
        const reservation = await getOne(
            'SELECT * FROM reservas WHERE id = ?',
            [id]
        );

        if (!reservation) {
            return res.status(404).json({
                success: false,
                message: 'Reserva no encontrada'
            });
        }

        // Verificar permisos
        if (role === 'cliente' && reservation.usuario_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para cancelar esta reserva'
            });
        }

        // Verificar que se puede cancelar
        if (reservation.estado === 'cancelada') {
            return res.status(400).json({
                success: false,
                message: 'La reserva ya está cancelada'
            });
        }

        // Verificar política de cancelación (ejemplo: no cancelar el mismo día)
        const checkinDate = new Date(reservation.fecha_checkin);
        const now = new Date();
        const hoursUntilCheckin = (checkinDate - now) / (1000 * 60 * 60);

        if (hoursUntilCheckin < 24) {
            return res.status(400).json({
                success: false,
                message: 'No se puede cancelar reservas con menos de 24 horas de anticipación'
            });
        }

        // Cancelar reserva
        await executeQuery(
            'UPDATE reservas SET estado = "cancelada", updated_at = NOW() WHERE id = ?',
            [id]
        );

        // Liberar habitación si estaba marcada como ocupada
        await executeQuery(
            'UPDATE habitaciones SET estado = "disponible" WHERE id = ? AND estado = "ocupada"',
            [reservation.habitacion_id]
        );

        res.json({
            success: true,
            message: 'Reserva cancelada exitosamente'
        });

    } catch (error) {
        console.error('Error cancelando reserva:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * PUT /api/reservations/:id/confirm
 * Confirmar reserva (Solo administradores)
 */
router.put('/:id/confirm', authenticateToken, requireRole(['administrador']), async (req, res) => {
    try {
        const { id } = req.params;

        const reservation = await getOne(
            'SELECT * FROM reservas WHERE id = ?',
            [id]
        );

        if (!reservation) {
            return res.status(404).json({
                success: false,
                message: 'Reserva no encontrada'
            });
        }

        if (reservation.estado !== 'pendiente') {
            return res.status(400).json({
                success: false,
                message: 'Solo se pueden confirmar reservas pendientes'
            });
        }

        // Confirmar reserva
        await executeQuery(
            'UPDATE reservas SET estado = "confirmada", updated_at = NOW() WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Reserva confirmada exitosamente'
        });

    } catch (error) {
        console.error('Error confirmando reserva:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

module.exports = router;