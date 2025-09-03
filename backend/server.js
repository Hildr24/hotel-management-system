const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Importar rutas
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const reservationRoutes = require('./routes/reservations');
const paymentRoutes = require('./routes/payments');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Ruta principal - servir index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Ruta para servir archivos HTML específicos
app.get('/:page', (req, res) => {
    const page = req.params.page;
    const validPages = ['register', 'dashboard-admin', 'dashboard-cliente', 'dashboard-contador', 'habitaciones', 'reservas'];
    
    if (validPages.includes(page)) {
        res.sendFile(path.join(__dirname, `../frontend/${page}.html`));
    } else {
        res.redirect('/');
    }
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({ 
        success: false, 
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Error interno'
    });
});

// Ruta 404
app.use('*', (req, res) => {
    res.status(404).json({ 
        success: false, 
        message: 'Ruta no encontrada' 
    });
});

// Inicializar servidor
app.listen(PORT, () => {
    console.log(`🏨 Servidor del hotel ejecutándose en http://localhost:${PORT}`);
    console.log(`📊 Panel de administración: http://localhost:${PORT}/dashboard-admin`);
    console.log(`👥 Panel de cliente: http://localhost:${PORT}/dashboard-cliente`);
    console.log(`💰 Panel contador: http://localhost:${PORT}/dashboard-contador`);
});

module.exports = app;