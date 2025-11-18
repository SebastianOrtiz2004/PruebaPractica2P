const express = require('express');
const bcrypt = require('bcryptjs');
const { generateToken, authenticateToken } = require('../middleware/auth');
const db = require('../config/database');
const { dbCircuitBreaker } = require('../config/circuitBreakerConfig');

const router = express.Router();

/**
 * POST /api/auth/register
 * Registra un nuevo usuario
 */
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Verificar si el usuario ya existe
    const checkUser = await dbCircuitBreaker.execute(
      () => db.query('SELECT id FROM users WHERE email = ?', [email])
    );

    if (checkUser[0].length > 0) {
      return res.status(409).json({ error: 'El usuario ya existe' });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear usuario
    const result = await dbCircuitBreaker.execute(
      () => db.query(
        'INSERT INTO users (email, password, name, created_at) VALUES (?, ?, ?, NOW())',
        [email, hashedPassword, name || email]
      )
    );

    const userId = result[0].insertId;

    // Generar token JWT
    const token = generateToken({ id: userId, email, role: 'user' });

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        id: userId,
        email,
        name: name || email
      }
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Autentica un usuario y devuelve un JWT
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Buscar usuario
    const result = await dbCircuitBreaker.execute(
      () => db.query('SELECT * FROM users WHERE email = ?', [email])
    );

    const users = result[0];

    if (users.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = users[0];

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Generar token JWT
    const token = generateToken({ 
      id: user.id, 
      email: user.email,
      role: user.role || 'user'
    });

    res.json({
      message: 'Login exitoso',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      }
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

/**
 * GET /api/auth/profile
 * Obtiene el perfil del usuario autenticado (requiere token)
 */
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const result = await dbCircuitBreaker.execute(
      () => db.query('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [req.user.id])
    );

    const users = result[0];

    if (users.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      user: users[0]
    });
  } catch (error) {
    if (error.message.includes('Circuit Breaker')) {
      error.circuitBreakerOpen = true;
    }
    next(error);
  }
});

module.exports = router;

