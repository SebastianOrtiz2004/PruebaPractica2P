const CircuitBreaker = require('../middleware/circuitBreaker');

// Circuit Breaker para conexiones a BD
const dbCircuitBreaker = new CircuitBreaker({
  name: 'DatabaseConnection',
  timeout: 5000,
  errorThreshold: 5,
  resetTimeout: 30000
});

module.exports = { dbCircuitBreaker };

