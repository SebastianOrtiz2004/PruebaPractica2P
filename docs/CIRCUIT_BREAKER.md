# Implementación de Circuit Breaker

## Descripción

El Circuit Breaker es un patrón de diseño que previene fallos en cascada y mejora la resiliencia de la aplicación cuando un servicio dependiente (como la base de datos) falla.

## Estados del Circuit Breaker

```
┌─────────┐
│ CLOSED  │ ← Estado normal, todas las solicitudes pasan
└────┬────┘
     │
     │ (5 errores consecutivos)
     ▼
┌─────────┐
│  OPEN   │ ← Rechaza todas las solicitudes inmediatamente
└────┬────┘
     │
     │ (30 segundos de timeout)
     ▼
┌─────────────┐
│ HALF_OPEN   │ ← Permite una solicitud de prueba
└────┬────────┘
     │
     ├─ (éxito) ──→ CLOSED
     │
     └─ (fallo) ──→ OPEN
```

## Diagrama de Estados

```
                    ┌─────────────────┐
                    │     CLOSED      │
                    │  (Funcionando)  │
                    └────────┬────────┘
                             │
                             │ Solicitudes pasan normalmente
                             │
                    ┌────────▼────────┐
                    │  Monitoreando   │
                    │   errores...    │
                    └────────┬────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
        (5 errores)              (todo OK)
                │                         │
                ▼                         │
        ┌───────────────┐                │
        │     OPEN      │                │
        │ (Protegiendo) │                │
        └───────┬───────┘                │
                │                        │
                │ (30s timeout)          │
                ▼                        │
        ┌───────────────┐                │
        │  HALF_OPEN    │                │
        │  (Probando)   │                │
        └───────┬───────┘                │
                │                        │
        ┌───────┴────────┐               │
        │                │               │
    (éxito)          (fallo)            │
        │                │               │
        ▼                ▼               │
    ┌────────┐      ┌────────┐          │
    │ CLOSED │      │  OPEN  │          │
    └────────┘      └────────┘          │
                                        │
                                        │
                                        └────────┐
                                                 │
                                        ┌────────▼────────┐
                                        │     CLOSED      │
                                        └─────────────────┘
```

## Implementación

### Clase CircuitBreaker (middleware/circuitBreaker.js)

```javascript
class CircuitBreaker {
  constructor(options) {
    this.timeout = options.timeout || 5000;        // Timeout de solicitud
    this.errorThreshold = options.errorThreshold || 5;  // Errores antes de abrir
    this.resetTimeout = options.resetTimeout || 30000;  // Tiempo antes de HALF_OPEN
    
    this.state = 'CLOSED';      // Estado inicial
    this.failures = 0;          // Contador de fallos
    this.lastFailureTime = null;
  }
}
```

### Flujo de Ejecución

```javascript
async execute(fn, ...args) {
  // 1. Verificar estado
  if (this.state === 'OPEN') {
    // Verificar si ha pasado el tiempo de reset
    if (Date.now() - this.lastFailureTime >= this.resetTimeout) {
      this.state = 'HALF_OPEN';
    } else {
      throw new Error('Circuit Breaker está OPEN');
    }
  }

  try {
    // 2. Ejecutar con timeout
    const result = await Promise.race([
      fn(...args),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), this.timeout)
      )
    ]);

    // 3. Éxito
    this.onSuccess();
    return result;

  } catch (error) {
    // 4. Fallo
    this.onFailure();
    throw error;
  }
}
```

## Aplicación en la Aplicación

### Uso con Base de Datos

```javascript
// En routes/products.js
const result = await dbCircuitBreaker.execute(
  () => db.query('SELECT * FROM products')
);
```

### Monitoreo del Estado

El endpoint `/health` muestra el estado del Circuit Breaker:

```json
{
  "status": "OK",
  "service": "CloudStore UTA",
  "circuitBreaker": {
    "state": "CLOSED",
    "failures": 0,
    "lastFailureTime": null,
    "successCount": 150
  }
}
```

## Escenarios de Uso

### Escenario 1: Funcionamiento Normal (CLOSED)

```
Request → Circuit Breaker (CLOSED) → Base de Datos → Response
         ✅ Solicitud pasa
         ✅ failures = 0
```

### Escenario 2: Fallos Múltiples (CLOSED → OPEN)

```
Request 1 → BD Error → failures = 1
Request 2 → BD Error → failures = 2
Request 3 → BD Error → failures = 3
Request 4 → BD Error → failures = 4
Request 5 → BD Error → failures = 5 → State: OPEN
Request 6 → Circuit Breaker rechaza inmediatamente (sin intentar BD)
```

### Escenario 3: Recuperación (OPEN → HALF_OPEN → CLOSED)

```
State: OPEN (desde hace 30s)
Request → Circuit Breaker (HALF_OPEN) → Base de Datos → ✅ Éxito
         → State: CLOSED
         → failures = 0
```

### Escenario 4: Recuperación Fallida (HALF_OPEN → OPEN)

```
State: OPEN (desde hace 30s)
Request → Circuit Breaker (HALF_OPEN) → Base de Datos → ❌ Error
         → State: OPEN
         → lastFailureTime = ahora
```

## Pseudocódigo del Circuit Breaker

```
CLASE CircuitBreaker:
  ATRIBUTOS:
    state: CLOSED | OPEN | HALF_OPEN
    failures: número
    errorThreshold: 5
    resetTimeout: 30000ms
    lastFailureTime: timestamp

  MÉTODO execute(función):
    SI state == OPEN:
      SI (ahora - lastFailureTime) >= resetTimeout:
        state = HALF_OPEN
      SINO:
        LANZAR Error("Circuit Breaker abierto")
    
    INTENTAR:
      resultado = ejecutar función con timeout
      onSuccess()
      RETORNAR resultado
    CAPTURAR error:
      onFailure()
      LANZAR error

  MÉTODO onSuccess():
    failures = 0
    SI state == HALF_OPEN:
      state = CLOSED

  MÉTODO onFailure():
    failures++
    lastFailureTime = ahora
    SI state == HALF_OPEN:
      state = OPEN
    SINO SI state == CLOSED Y failures >= errorThreshold:
      state = OPEN
```

## Beneficios

1. **Previene Fallos en Cascada**: No sobrecarga servicios que ya están fallando
2. **Recuperación Automática**: Detecta cuando el servicio se recupera
3. **Mejor UX**: Respuestas rápidas cuando el servicio está caído
4. **Monitoreo**: Proporciona métricas sobre el estado del sistema

## Configuración Recomendada

```javascript
// Para producción
const dbCircuitBreaker = new CircuitBreaker({
  name: 'DatabaseConnection',
  timeout: 5000,           // 5 segundos
  errorThreshold: 5,       // 5 errores antes de abrir
  resetTimeout: 30000      // 30 segundos antes de intentar recuperación
});

// Para desarrollo/testing
const testCircuitBreaker = new CircuitBreaker({
  timeout: 2000,
  errorThreshold: 3,
  resetTimeout: 10000
});
```

## Integración con Microservicios

El Circuit Breaker puede aplicarse entre microservicios:

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│  Servicio A │────────▶│ Circuit      │────────▶│  Servicio B │
│             │         │ Breaker      │         │             │
└─────────────┘         └──────────────┘         └─────────────┘
                              │
                              │ Si Servicio B falla:
                              │ - CLOSED → OPEN
                              │ - Rechaza requests
                              │ - Espera recuperación
```

## Métricas y Monitoreo

El Circuit Breaker expone:
- Estado actual (CLOSED/OPEN/HALF_OPEN)
- Número de fallos
- Tiempo del último fallo
- Número de éxitos

Estas métricas pueden integrarse con sistemas de monitoreo como:
- Azure Monitor
- Google Cloud Monitoring
- Prometheus + Grafana

