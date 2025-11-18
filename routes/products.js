const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const { dbCircuitBreaker } = require('../config/circuitBreakerConfig');

const router = express.Router();

/**
 * GET /api/products
 * Lista todos los productos (público)
 */
router.get('/', async (req, res, next) => {
  try {
    const result = await dbCircuitBreaker.execute(
      () => db.query(
        'SELECT id, name, description, price, stock, created_at FROM products ORDER BY created_at DESC'
      )
    );

    res.json({
      products: result[0],
      count: result[0].length
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * GET /api/products/:id
 * Obtiene un producto por ID (público)
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await dbCircuitBreaker.execute(
      () => db.query(
        'SELECT id, name, description, price, stock, created_at FROM products WHERE id = ?',
        [id]
      )
    );

    if (result[0].length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({
      product: result[0][0]
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * POST /api/products
 * Crea un nuevo producto (requiere autenticación)
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { name, description, price, stock } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Nombre y precio son requeridos' });
    }

    const result = await dbCircuitBreaker.execute(
      () => db.query(
        'INSERT INTO products (name, description, price, stock, created_at) VALUES (?, ?, ?, ?, NOW())',
        [name, description || '', parseFloat(price), parseInt(stock) || 0]
      )
    );

    const productId = result[0].insertId;

    // Obtener el producto creado
    const productResult = await dbCircuitBreaker.execute(
      () => db.query(
        'SELECT id, name, description, price, stock, created_at FROM products WHERE id = ?',
        [productId]
      )
    );

    res.status(201).json({
      message: 'Producto creado exitosamente',
      product: productResult[0][0]
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * PUT /api/products/:id
 * Actualiza un producto existente (requiere autenticación)
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Nombre y precio son requeridos' });
    }

    // Verificar que el producto existe
    const checkResult = await dbCircuitBreaker.execute(
      () => db.query('SELECT id FROM products WHERE id = ?', [id])
    );

    if (checkResult[0].length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Actualizar el producto
    await dbCircuitBreaker.execute(
      () => db.query(
        'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, updated_at = NOW() WHERE id = ?',
        [name, description || '', parseFloat(price), parseInt(stock) || 0, id]
      )
    );

    // Obtener el producto actualizado
    const productResult = await dbCircuitBreaker.execute(
      () => db.query(
        'SELECT id, name, description, price, stock, created_at, updated_at FROM products WHERE id = ?',
        [id]
      )
    );

    res.json({
      message: 'Producto actualizado exitosamente',
      product: productResult[0][0]
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * DELETE /api/products/:id
 * Elimina un producto (requiere autenticación)
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verificar que el producto existe
    const checkResult = await dbCircuitBreaker.execute(
      () => db.query('SELECT id, name FROM products WHERE id = ?', [id])
    );

    if (checkResult[0].length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    // Eliminar el producto
    await dbCircuitBreaker.execute(
      () => db.query('DELETE FROM products WHERE id = ?', [id])
    );

    res.json({
      message: 'Producto eliminado exitosamente',
      deletedProduct: checkResult[0][0]
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

module.exports = router;

