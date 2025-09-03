const mysql = require('mysql2/promise');

// Configuración de la base de datos
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hotel_management',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    acquireTimeout: 60000,
    timeout: 60000
};

// Pool de conexiones
const pool = mysql.createPool(dbConfig);

// Función para probar la conexión
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Conexión a MySQL establecida exitosamente');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Error conectando a MySQL:', error.message);
        console.log('💡 Asegúrate de que MySQL esté ejecutándose y la base de datos "hotel_management" exista');
        return false;
    }
}

// Función para ejecutar consultas
async function executeQuery(query, params = []) {
    try {
        const [rows] = await pool.execute(query, params);
        return rows;
    } catch (error) {
        console.error('Error en consulta SQL:', error.message);
        throw error;
    }
}

// Función para obtener un solo registro
async function getOne(query, params = []) {
    try {
        const [rows] = await pool.execute(query, params);
        return rows[0] || null;
    } catch (error) {
        console.error('Error en consulta SQL:', error.message);
        throw error;
    }
}

// Función para insertar y obtener el ID insertado
async function insertAndGetId(query, params = []) {
    try {
        const [result] = await pool.execute(query, params);
        return result.insertId;
    } catch (error) {
        console.error('Error en inserción SQL:', error.message);
        throw error;
    }
}

// Inicializar conexión al cargar el módulo
testConnection();

module.exports = {
    pool,
    executeQuery,
    getOne,
    insertAndGetId,
    testConnection
};