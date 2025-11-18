const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

/**
 * Configuración de conexión a la base de datos
 * En producción, usar Private Endpoint o Firewall + SSL
 */
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cloudstore_uta',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // Configurar UTF-8 en cada conexión nueva
  typeCast: function (field, next) {
    if (field.type === 'VAR_STRING' || field.type === 'STRING' || field.type === 'TEXT') {
      return field.string();
    }
    return next();
  },
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false // En producción, configurar certificados apropiados
  } : false
});

// Configurar UTF-8 para todas las conexiones del pool
pool.on('connection', (connection) => {
  connection.query('SET NAMES utf8mb4');
  connection.query('SET CHARACTER SET utf8mb4');
});

/**
 * Función helper para ejecutar queries
 */
const query = async (sql, params) => {
  try {
    const [rows, fields] = await pool.execute(sql, params);
    return [rows, fields];
  } catch (error) {
    console.error('Error en consulta a BD:', error);
    throw error;
  }
};

/**
 * Verificar conexión a la base de datos
 */
const testConnection = async () => {
  try {
    const [rows] = await pool.execute('SELECT 1 as test');
    console.log('✅ Conexión a base de datos exitosa');
    return true;
  } catch (error) {
    console.error('❌ Error conectando a la base de datos:', error.message);
    return false;
  }
};

module.exports = {
  pool,
  query,
  testConnection
};

