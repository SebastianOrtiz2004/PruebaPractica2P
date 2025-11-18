/**
 * Script para probar la conexión a la base de datos
 * Ejecutar: node scripts/test-connection.js
 */

require('dotenv').config();
const db = require('../config/database');

async function testConnection() {
  console.log('🔍 Probando conexión a la base de datos...\n');
  
  console.log('Configuración:');
  console.log(`  Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`  Port: ${process.env.DB_PORT || 3306}`);
  console.log(`  Database: ${process.env.DB_NAME || 'cloudstore_uta'}`);
  console.log(`  User: ${process.env.DB_USER || 'root'}`);
  console.log(`  SSL: ${process.env.DB_SSL === 'true' ? 'Habilitado' : 'Deshabilitado'}\n`);

  try {
    // Test 1: Conexión básica
    console.log('Test 1: Verificando conexión...');
    const connected = await db.testConnection();
    if (!connected) {
      process.exit(1);
    }

    // Test 2: Consulta simple
    console.log('\nTest 2: Ejecutando consulta simple...');
    const [rows] = await db.query('SELECT VERSION() as version, DATABASE() as db_name');
    console.log(`✅ Versión MySQL: ${rows[0].version}`);
    console.log(`✅ Base de datos: ${rows[0].db_name}`);

    // Test 3: Verificar tablas
    console.log('\nTest 3: Verificando tablas...');
    const [tables] = await db.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ?
    `, [process.env.DB_NAME || 'cloudstore_uta']);
    
    console.log(`✅ Tablas encontradas: ${tables.length}`);
    tables.forEach(table => {
      console.log(`   - ${table.TABLE_NAME}`);
    });

    // Test 4: Consultar productos
    console.log('\nTest 4: Consultando productos...');
    const [products] = await db.query('SELECT COUNT(*) as count FROM products');
    console.log(`✅ Productos en BD: ${products[0].count}`);

    // Test 5: Insertar y consultar
    console.log('\nTest 5: Insertando registro de prueba...');
    const [insertResult] = await db.query(
      'INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)',
      ['Producto de Prueba', 'Descripción de prueba', 99.99, 1]
    );
    console.log(`✅ Producto insertado con ID: ${insertResult.insertId}`);

    // Consultar el producto insertado
    const [product] = await db.query('SELECT * FROM products WHERE id = ?', [insertResult.insertId]);
    console.log(`✅ Producto recuperado: ${JSON.stringify(product[0], null, 2)}`);

    // Eliminar el producto de prueba
    await db.query('DELETE FROM products WHERE id = ?', [insertResult.insertId]);
    console.log(`✅ Producto de prueba eliminado`);

    console.log('\n✅ Todos los tests pasaron exitosamente!');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Error en los tests:');
    console.error(error.message);
    console.error('\nStack trace:');
    console.error(error.stack);
    process.exit(1);
  }
}

testConnection();

