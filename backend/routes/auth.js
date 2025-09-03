const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { executeQuery, getOne, insertAndGetId } = require('../db');
const { validateAuthInput, authenticateToken } = require('../utils/middleware');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'hotel_secret_key_2024';

/**
 * POST /api/auth/register
 * Registrar nuevo usuario
 */
router.post('/register', validateAuthInput, async (req, res) => {
    try {
        const { username, email, password, role = 'cliente' } = req.body;

        // Verificar si el usuario ya existe
        const existingUser = await getOne(
            'SELECT id FROM usuarios WHERE email = ? OR username = ?',
            [email, username]
        );

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'El usuario o email ya existe'
            });
        }

        // Encriptar contraseña
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Insertar usuario
        const userId = await insertAndGetId(
            `INSERT INTO usuarios (username, email, password, role, created_at) 
             VALUES (?, ?, ?, ?, NOW())`,
            [username, email, hashedPassword, role]
        );

        // Generar token JWT
        const token = jwt.sign(
            { userId, username, email, role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            data: {
                userId,
                username,
                email,
                role,
                token
            }
        });

    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * POST /api/auth/login
 * Iniciar sesión
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password, remember } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son requeridos'
            });
        }

        // Buscar usuario
        const user = await getOne(
            'SELECT * FROM usuarios WHERE email = ? AND activo = 1',
            [email]
        );

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        // Actualizar último acceso
        await executeQuery(
            'UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?',
            [user.id]
        );

        // Generar token con expiración extendida si "remember" está activado
        const expiresIn = remember ? '7d' : '24h';
        const token = jwt.sign(
            { 
                userId: user.id, 
                username: user.username, 
                email: user.email, 
                role: user.role 
            },
            JWT_SECRET,
            { expiresIn }
        );

        res.json({
            success: true,
            message: 'Inicio de sesión exitoso',
            data: {
                userId: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                token,
                remember
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * POST /api/auth/forgot-password
 * Recuperar contraseña (simulado)
 */
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email es requerido'
            });
        }

        // Verificar si el usuario existe
        const user = await getOne(
            'SELECT id, username FROM usuarios WHERE email = ? AND activo = 1',
            [email]
        );

        if (!user) {
            // Por seguridad, no revelamos si el email existe o no
            return res.json({
                success: true,
                message: 'Si el email existe, se enviará un enlace de recuperación'
            });
        }

        // Generar token temporal (válido por 1 hora)
        const resetToken = jwt.sign(
            { userId: user.id, type: 'password_reset' },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        // Guardar token en base de datos
        await executeQuery(
            `INSERT INTO password_resets (user_id, token, expires_at) 
             VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
            [user.id, resetToken]
        );

        // En un entorno real, aquí se enviaría el email
        console.log(`📧 Enlace de recuperación para ${email}: http://localhost:3000/reset-password?token=${resetToken}`);

        res.json({
            success: true,
            message: 'Si el email existe, se enviará un enlace de recuperación',
            resetLink: `http://localhost:3000/reset-password?token=${resetToken}` // Solo para desarrollo
        });

    } catch (error) {
        console.error('Error en forgot-password:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * GET /api/auth/verify-token
 * Verificar token JWT
 */
router.get('/verify-token', authenticateToken, (req, res) => {
    res.json({
        success: true,
        message: 'Token válido',
        data: {
            userId: req.user.userId,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role
        }
    });
});

module.exports = router;