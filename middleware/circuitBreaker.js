/**
 * Circuit Breaker Pattern Implementation
 * Estados: CLOSED, OPEN, HALF_OPEN
 * 
 * CLOSED: Funcionamiento normal, todas las solicitudes pasan
 * OPEN: Fallo detectado, todas las solicitudes se rechazan inmediatamente
 * HALF_OPEN: Estado de prueba, permite una solicitud para verificar si el servicio se recuperó
 */

class CircuitBreaker {
  constructor(options = {}) {
    this.name = options.name || 'CircuitBreaker';
    this.timeout = options.timeout || 5000; // Tiempo máximo de espera
    this.errorThreshold = options.errorThreshold || 5; // Número de errores antes de abrir
    this.resetTimeout = options.resetTimeout || 30000; // Tiempo antes de intentar HALF_OPEN
    
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.failures = 0;
    this.lastFailureTime = null;
    this.successCount = 0;
  }

  /**
   * Ejecuta una función con protección del Circuit Breaker
   */
  async execute(fn, ...args) {
    // Verificar si el circuito está abierto
    if (this.state === 'OPEN') {
      // Verificar si ha pasado el tiempo de reset
      if (Date.now() - this.lastFailureTime >= this.resetTimeout) {
        this.state = 'HALF_OPEN';
        console.log(`[${this.name}] Circuit Breaker: OPEN → HALF_OPEN (intentando recuperación)`);
      } else {
        throw new Error(`Circuit Breaker está OPEN. Servicio no disponible. Reintentar en ${Math.ceil((this.resetTimeout - (Date.now() - this.lastFailureTime)) / 1000)}s`);
      }
    }

    try {
      // Ejecutar la función con timeout
      const result = await Promise.race([
        fn(...args),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), this.timeout)
        )
      ]);

      // Éxito: resetear contadores
      this.onSuccess();
      return result;

    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  /**
   * Maneja un éxito
   */
  onSuccess() {
    this.failures = 0;
    
    if (this.state === 'HALF_OPEN') {
      // Si está en HALF_OPEN y hay éxito, volver a CLOSED
      this.state = 'CLOSED';
      console.log(`[${this.name}] Circuit Breaker: HALF_OPEN → CLOSED (servicio recuperado)`);
    }
    
    this.successCount++;
  }

  /**
   * Maneja un fallo
   */
  onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.state === 'HALF_OPEN') {
      // Si está en HALF_OPEN y falla, volver a OPEN
      this.state = 'OPEN';
      console.log(`[${this.name}] Circuit Breaker: HALF_OPEN → OPEN (servicio aún no disponible)`);
    } else if (this.state === 'CLOSED' && this.failures >= this.errorThreshold) {
      // Si está en CLOSED y alcanza el umbral, abrir
      this.state = 'OPEN';
      console.log(`[${this.name}] Circuit Breaker: CLOSED → OPEN (umbral de errores alcanzado: ${this.failures})`);
    }
  }

  /**
   * Obtiene el estado actual
   */
  getState() {
    return {
      state: this.state,
      failures: this.failures,
      lastFailureTime: this.lastFailureTime,
      successCount: this.successCount
    };
  }

  /**
   * Resetea el Circuit Breaker manualmente
   */
  reset() {
    this.state = 'CLOSED';
    this.failures = 0;
    this.lastFailureTime = null;
    this.successCount = 0;
    console.log(`[${this.name}] Circuit Breaker reseteado manualmente`);
  }
}

module.exports = CircuitBreaker;

