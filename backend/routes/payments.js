const express = require('express');
const PDFDocument = require('pdfkit');
const { executeQuery, getOne, insertAndGetId } = require('../db');
const { authenticateToken } = require('../utils/middleware');

const router = express.Router();

/**
 * POST /api/payments/process
 * Procesar pago de reserva
 */
router.post('/process', authenticateToken, async (req, res) => {
    try {
        const { reserva_id, metodo_pago, datos_pago } = req.body;
        const { userId } = req.user;

        // Validaciones básicas
        if (!reserva_id || !metodo_pago || !datos_pago) {
            return res.status(400).json({
                success: false,
                message: 'Reserva ID, método de pago y datos de pago son requeridos'
            });
        }

        // Obtener reserva
        const reservation = await getOne(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo,
                    u.username, u.email
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             JOIN usuarios u ON r.usuario_id = u.id
             WHERE r.id = ? AND r.usuario_id = ?`,
            [reserva_id, userId]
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
                message: 'La reserva ya fue procesada'
            });
        }

        // Simular procesamiento de pago
        const paymentSuccess = await simulatePaymentProcessing(metodo_pago, datos_pago);

        if (!paymentSuccess.success) {
            return res.status(400).json({
                success: false,
                message: paymentSuccess.message
            });
        }

        // Registrar pago en la base de datos
        const paymentId = await insertAndGetId(
            `INSERT INTO pagos (reserva_id, usuario_id, monto, metodo_pago, 
                               transaction_id, estado, created_at) 
             VALUES (?, ?, ?, ?, ?, 'completado', NOW())`,
            [reserva_id, userId, reservation.precio_total, metodo_pago, paymentSuccess.transactionId]
        );

        // Actualizar estado de reserva
        await executeQuery(
            'UPDATE reservas SET estado = "confirmada", updated_at = NOW() WHERE id = ?',
            [reserva_id]
        );

        // Marcar habitación como ocupada si es para hoy
        const today = new Date().toISOString().split('T')[0];
        const checkinDate = new Date(reservation.fecha_checkin).toISOString().split('T')[0];
        
        if (checkinDate === today) {
            await executeQuery(
                'UPDATE habitaciones SET estado = "ocupada" WHERE id = ?',
                [reservation.habitacion_id]
            );
        }

        res.json({
            success: true,
            message: 'Pago procesado exitosamente',
            data: {
                paymentId,
                transactionId: paymentSuccess.transactionId,
                reservationStatus: 'confirmada'
            }
        });

    } catch (error) {
        console.error('Error procesando pago:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * GET /api/payments/invoice/:reserva_id
 * Generar y descargar factura en PDF
 */
router.get('/invoice/:reserva_id', authenticateToken, async (req, res) => {
    try {
        const { reserva_id } = req.params;
        const { userId, role } = req.user;

        // Obtener datos completos de la reserva y pago
        const invoiceData = await getOne(
            `SELECT r.*, h.numero as habitacion_numero, h.tipo as habitacion_tipo, h.precio,
                    u.username, u.email, p.transaction_id, p.metodo_pago, p.created_at as fecha_pago,
                    DATEDIFF(r.fecha_checkout, r.fecha_checkin) as noches
             FROM reservas r
             JOIN habitaciones h ON r.habitacion_id = h.id
             JOIN usuarios u ON r.usuario_id = u.id
             LEFT JOIN pagos p ON r.id = p.reserva_id
             WHERE r.id = ? AND (r.usuario_id = ? OR ? IN ('administrador', 'contador'))`,
            [reserva_id, userId, role]
        );

        if (!invoiceData) {
            return res.status(404).json({
                success: false,
                message: 'Factura no encontrada'
            });
        }

        if (!invoiceData.transaction_id) {
            return res.status(400).json({
                success: false,
                message: 'No se puede generar factura sin pago confirmado'
            });
        }

        // Generar PDF
        const doc = new PDFDocument();
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=factura-${reserva_id}.pdf`);
        
        doc.pipe(res);

        // Encabezado
        doc.fontSize(20).text('HOTEL GRAND PALACE', 50, 50);
        doc.fontSize(12).text('Sistema de Gestión Hotelera', 50, 80);
        doc.text('📧 info@grandpalace.com | 📞 +57 300 123 4567', 50, 100);
        
        // Línea separadora
        doc.moveTo(50, 120).lineTo(550, 120).stroke();

        // Información de factura
        doc.fontSize(16).text('FACTURA DE RESERVA', 50, 140);
        doc.fontSize(12).text(`Factura #: INV-${reserva_id.toString().padStart(6, '0')}`, 50, 170);
        doc.text(`Fecha: ${new Date(invoiceData.fecha_pago).toLocaleDateString('es-CO')}`, 50, 190);

        // Información del cliente
        doc.text('DATOS DEL CLIENTE:', 50, 220);
        doc.text(`Nombre: ${invoiceData.username}`, 50, 240);
        doc.text(`Email: ${invoiceData.email}`, 50, 260);

        // Información de la reserva
        doc.text('DETALLES DE LA RESERVA:', 300, 220);
        doc.text(`Habitación: #${invoiceData.habitacion_numero} - ${invoiceData.habitacion_tipo}`, 300, 240);
        doc.text(`Check-in: ${new Date(invoiceData.fecha_checkin).toLocaleDateString('es-CO')}`, 300, 260);
        doc.text(`Check-out: ${new Date(invoiceData.fecha_checkout).toLocaleDateString('es-CO')}`, 300, 280);
        doc.text(`Huéspedes: ${invoiceData.huespedes}`, 300, 300);
        doc.text(`Noches: ${invoiceData.noches}`, 300, 320);

        // Tabla de precios
        doc.moveTo(50, 350).lineTo(550, 350).stroke();
        doc.text('DESCRIPCIÓN', 50, 360);
        doc.text('CANTIDAD', 300, 360);
        doc.text('PRECIO UNITARIO', 400, 360);
        doc.text('TOTAL', 500, 360);
        doc.moveTo(50, 380).lineTo(550, 380).stroke();

        doc.text(`${invoiceData.habitacion_tipo}`, 50, 390);
        doc.text(`${invoiceData.noches}`, 300, 390);
        doc.text(`$${Number(invoiceData.precio).toLocaleString('es-CO')}`, 400, 390);
        doc.text(`$${Number(invoiceData.precio_total).toLocaleString('es-CO')}`, 500, 390);

        // Total
        doc.moveTo(400, 420).lineTo(550, 420).stroke();
        doc.fontSize(14).text(`TOTAL A PAGAR: $${Number(invoiceData.precio_total).toLocaleString('es-CO')}`, 400, 430);

        // Información de pago
        doc.fontSize(12).text('INFORMACIÓN DE PAGO:', 50, 470);
        doc.text(`Método: ${invoiceData.metodo_pago.toUpperCase()}`, 50, 490);
        doc.text(`Transacción: ${invoiceData.transaction_id}`, 50, 510);
        doc.text(`Estado: PAGADO`, 50, 530);

        // Pie de página
        doc.fontSize(10).text('Gracias por hospedarse en Hotel Grand Palace', 50, 700);
        doc.text('Esta factura fue generada automáticamente por nuestro sistema.', 50, 720);

        doc.end();

    } catch (error) {
        console.error('Error generando factura:', error);
        res.status(500).json({
            success: false,
            message: 'Error generando factura'
        });
    }
});

/**
 * Función para simular procesamiento de pago
 */
async function simulatePaymentProcessing(metodo_pago, datos_pago) {
    // Simular tiempo de procesamiento
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Validaciones básicas según método de pago
    if (metodo_pago === 'tarjeta') {
        const { numero_tarjeta, cvv, fecha_expiracion, titular } = datos_pago;

        if (!numero_tarjeta || !cvv || !fecha_expiracion || !titular) {
            return {
                success: false,
                message: 'Datos de tarjeta incompletos'
            };
        }

        // Simular validación de tarjeta
        if (numero_tarjeta.length < 13 || numero_tarjeta.length > 19) {
            return {
                success: false,
                message: 'Número de tarjeta inválido'
            };
        }

        if (cvv.length < 3 || cvv.length > 4) {
            return {
                success: false,
                message: 'CVV inválido'
            };
        }

        // Simular éxito del 95% de las veces
        const success = Math.random() > 0.05;
        
        if (success) {
            return {
                success: true,
                transactionId: `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
            };
        } else {
            return {
                success: false,
                message: 'Pago rechazado por el banco'
            };
        }
    }

    // Para PSE u otros métodos
    if (metodo_pago === 'pse') {
        const { banco, tipo_documento, documento } = datos_pago;

        if (!banco || !tipo_documento || !documento) {
            return {
                success: false,
                message: 'Datos de PSE incompletos'
            };
        }

        // Simular éxito del 90% para PSE
        const success = Math.random() > 0.1;
        
        if (success) {
            return {
                success: true,
                transactionId: `PSE-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
            };
        } else {
            return {
                success: false,
                message: 'Transacción PSE no autorizada'
            };
        }
    }

    return {
        success: false,
        message: 'Método de pago no soportado'
    };
}

module.exports = router;