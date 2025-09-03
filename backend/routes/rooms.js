const express = require('express');
const { executeQuery, getOne, insertAndGetId } = require('../db');
const { authenticateToken, requireRole } = require('../utils/middleware');

const router = express.Router();

/**
 * GET /api/rooms
 * Obtener todas las habitaciones con filtros opcionales
 */
router.get('/', async (req, res) => {
    try {
        const { tipo, precio_min, precio_max, disponible, fecha_checkin, fecha_checkout } = req.query;
        
        let query = `
            SELECT h.*, 
                   CASE 
                       WHEN h.estado = 'disponible' THEN true 
                       ELSE false 
                   END as disponible_ahora
            FROM habitaciones h
            WHERE h.activa = 1
        `;
        const params = [];

        // Filtros opcionales
        if (tipo) {
            query += ' AND h.tipo = ?';
            params.push(tipo);
        }

        if (precio_min) {
            query += ' AND h.precio >= ?';
            params.push(parseFloat(precio_min));
        }

        if (precio_max) {
            query += ' AND h.precio <= ?';
            params.push(parseFloat(precio_max));
        }

        if (disponible === 'true') {
            query += ' AND h.estado = "disponible"';
        }

        // Verificar disponibilidad por fechas
        if (fecha_checkin && fecha_checkout) {
            query += `
                AND h.id NOT IN (
                    SELECT habitacion_id FROM reservas 
                    WHERE estado IN ('confirmada', 'activa') 
                    AND (
                        (fecha_checkin <= ? AND fecha_checkout > ?) OR
                        (fecha_checkin < ? AND fecha_checkout >= ?) OR
                        (fecha_checkin >= ? AND fecha_checkout <= ?)
                    )
                )
            `;
            params.push(fecha_checkin, fecha_checkin, fecha_checkout, fecha_checkout, fecha_checkin, fecha_checkout);
        }

        query += ' ORDER BY h.numero ASC';

        const rooms = await executeQuery(query, params);

        res.json({
            success: true,
            message: 'Habitaciones obtenidas exitosamente',
            data: rooms
        });

    } catch (error) {
        console.error('Error obteniendo habitaciones:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * GET /api/rooms/:id
 * Obtener habitación por ID
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const room = await getOne(
            'SELECT * FROM habitaciones WHERE id = ? AND activa = 1',
            [id]
        );

        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Habitación no encontrada'
            });
        }

        res.json({
            success: true,
            message: 'Habitación encontrada',
            data: room
        });

    } catch (error) {
        console.error('Error obteniendo habitación:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * POST /api/rooms
 * Crear nueva habitación (Solo administradores)
 */
router.post('/', authenticateToken, requireRole(['administrador']), async (req, res) => {
    try {
        const { numero, tipo, precio, descripcion, capacidad, amenidades } = req.body;

        // Validaciones
        if (!numero || !tipo || !precio || !capacidad) {
            return res.status(400).json({
                success: false,
                message: 'Número, tipo, precio y capacidad son requeridos'
            });
        }

        // Verificar que el número de habitación no exista
        const existingRoom = await getOne(
            'SELECT id FROM habitaciones WHERE numero = ?',
            [numero]
        );

        if (existingRoom) {
            return res.status(400).json({
                success: false,
                message: 'El número de habitación ya existe'
            });
        }

        const roomId = await insertAndGetId(
            `INSERT INTO habitaciones (numero, tipo, precio, descripcion, capacidad, amenidades, estado, activa, created_at) 
             VALUES (?, ?, ?, ?, ?, ?, 'disponible', 1, NOW())`,
            [numero, tipo, precio, descripcion || '', capacidad, amenidades || '']
        );

        res.status(201).json({
            success: true,
            message: 'Habitación creada exitosamente',
            data: { roomId }
        });

    } catch (error) {
        console.error('Error creando habitación:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * PUT /api/rooms/:id
 * Actualizar habitación (Solo administradores)
 */
router.put('/:id', authenticateToken, requireRole(['administrador']), async (req, res) => {
    try {
        const { id } = req.params;
        const { numero, tipo, precio, descripcion, capacidad, amenidades, estado } = req.body;

        // Verificar que la habitación existe
        const room = await getOne('SELECT * FROM habitaciones WHERE id = ?', [id]);
        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Habitación no encontrada'
            });
        }

        // Si se está cambiando el número, verificar que no exista otro
        if (numero && numero !== room.numero) {
            const existingRoom = await getOne(
                'SELECT id FROM habitaciones WHERE numero = ? AND id != ?',
                [numero, id]
            );

            if (existingRoom) {
                return res.status(400).json({
                    success: false,
                    message: 'El número de habitación ya existe'
                });
            }
        }

        await executeQuery(
            `UPDATE habitaciones SET 
                numero = COALESCE(?, numero),
                tipo = COALESCE(?, tipo),
                precio = COALESCE(?, precio),
                descripcion = COALESCE(?, descripcion),
                capacidad = COALESCE(?, capacidad),
                amenidades = COALESCE(?, amenidades),
                estado = COALESCE(?, estado),
                updated_at = NOW()
             WHERE id = ?`,
            [numero, tipo, precio, descripcion, capacidad, amenidades, estado, id]
        );

        res.json({
            success: true,
            message: 'Habitación actualizada exitosamente'
        });

    } catch (error) {
        console.error('Error actualizando habitación:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * DELETE /api/rooms/:id
 * Eliminar habitación (Solo administradores)
 */
router.delete('/:id', authenticateToken, requireRole(['administrador']), async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que la habitación existe
        const room = await getOne('SELECT * FROM habitaciones WHERE id = ?', [id]);
        if (!room) {
            return res.status(404).json({
                success: false,
                message: 'Habitación no encontrada'
            });
        }

        // Verificar si tiene reservas activas
        const activeReservations = await getOne(
            'SELECT id FROM reservas WHERE habitacion_id = ? AND estado IN ("confirmada", "activa")',
            [id]
        );

        if (activeReservations) {
            return res.status(400).json({
                success: false,
                message: 'No se puede eliminar habitación con reservas activas'
            });
        }

        // Marcar como inactiva en lugar de eliminar (soft delete)
        await executeQuery(
            'UPDATE habitaciones SET activa = 0, updated_at = NOW() WHERE id = ?',
            [id]
        );

        res.json({
            success: true,
            message: 'Habitación eliminada exitosamente'
        });

    } catch (error) {
        console.error('Error eliminando habitación:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

module.exports = router;