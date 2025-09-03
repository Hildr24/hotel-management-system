const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'hotel_secret_key_2024';

/**
 * Middleware para validar entrada de autenticación
 */
function validateAuthInput(req, res, next) {
    const { username, email, password } = req.body;

    // Validar campos requeridos
    if (!username || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username, email y contraseña son requeridos'
        });
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            message: 'Formato de email inválido'
        });
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: 'La contraseña debe tener al menos 6 caracteres'
        });
    }

    // Validar longitud de username
    if (username.length < 3) {
        return res.status(400).json({
            success: false,
            message: 'El username debe tener al menos 3 caracteres'
        });
    }

    next();
}

/**
 * Middleware para autenticar token JWT
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Token de acceso requerido'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                success: false,
                message: 'Token inválido o expirado'
            });
        }

        req.user = user;
        next();
    });
}

/**
 * Middleware para verificar roles específicos
 */
function requireRole(allowedRoles) {
    return (req, res, next) => {
        const userRole = req.user?.role;

        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para acceder a este recurso'
            });
        }

        next();
    };
}

/**
 * Middleware para logging de requests
 */
function logRequest(req, res, next) {
    const timestamp = new Date().toISOString();
    const method = req.method;
    const url = req.originalUrl;
    const userAgent = req.get('User-Agent') || 'Unknown';
    
    console.log(`[${timestamp}] ${method} ${url} - ${userAgent}`);
    next();
}

/**
 * Middleware para validar parámetros de paginación
 */
function validatePagination(req, res, next) {
    let { page = 1, limit = 10 } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);

    // Validar límites
    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100; // Máximo 100 elementos por página

    req.pagination = {
        page,
        limit,
        offset: (page - 1) * limit
    };

    next();
}

module.exports = {
    validateAuthInput,
    authenticateToken,
    requireRole,
    logRequest,
    validatePagination
};