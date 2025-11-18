const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const { dbCircuitBreaker } = require('./config/circuitBreakerConfig');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos (frontend) con codificación UTF-8
app.use(express.static('public', {
    setHeaders: (res, path) => {
        if (path.endsWith('.html') || path.endsWith('.js') || path.endsWith('.css')) {
            res.setHeader('Content-Type', `${path.endsWith('.html') ? 'text/html' : path.endsWith('.js') ? 'application/javascript' : 'text/css'}; charset=utf-8`);
        }
    }
}));

// Ruta de salud
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'CloudStore UTA',
    timestamp: new Date().toISOString(),
    circuitBreaker: dbCircuitBreaker.getState()
  });
});

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

// Nota: El frontend se sirve automáticamente desde /public/index.html
// cuando se accede a la ruta raíz (/)

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor',
    circuitBreaker: err.circuitBreakerOpen ? 'Circuit Breaker abierto' : undefined
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor CloudStore UTA ejecutándose en puerto ${PORT}`);
  console.log(`📍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔒 JWT Secret configurado: ${process.env.JWT_SECRET ? 'Sí' : 'No'}`);
});

module.exports = app;

