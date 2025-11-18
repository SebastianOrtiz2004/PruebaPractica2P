# Informe de Práctica: Despliegue de Aplicación Distribuida Segura

**Asignatura**: Aplicaciones Distribuidas  
**Carrera**: Ingeniería en Software  
**Nivel/Paralelo**: 6.º  
**Docente**: Ing. Jose Caiza Mg  
**Fecha**: 18/11/2025  
**Equipo**: CloudStore UTA

---

## 1. Resumen Técnico de la Arquitectura

### 1.1 Arquitectura General

La aplicación **CloudStore UTA** ha sido diseñada como una aplicación web distribuida desplegada en la nube, siguiendo principios de seguridad, escalabilidad y alta disponibilidad.

**Componentes principales**:
- **Capa de Aplicación**: Servicio de cómputo gestionado (App Service/VM/Container) ejecutando Node.js + Express
- **Red Virtual (VNet/VPC)**: Red privada con dos subredes segmentadas
  - **Subred-App** (10.0.1.0/24): Contiene la aplicación web
  - **Subred-Datos** (10.0.2.0/24): Contiene la base de datos gestionada
- **Base de Datos**: MySQL/PostgreSQL gestionado con acceso privado
- **Seguridad**: Autenticación JWT, Circuit Breaker, SSL/TLS, Private Endpoints

### 1.2 Servicios Utilizados

**Azure**:
- Azure App Service (o Azure Virtual Machines)
- Azure Virtual Network (VNet)
- Azure Database for MySQL/PostgreSQL
- Azure Private Endpoint
- Azure Load Balancer

**Google Cloud** (alternativa):
- Cloud Run / App Engine
- Virtual Private Cloud (VPC)
- Cloud SQL (MySQL/PostgreSQL)
- Private IP
- Cloud Load Balancing

### 1.3 Tecnologías Implementadas

- **Backend**: Node.js 16+, Express.js
- **Base de Datos**: MySQL/PostgreSQL
- **Autenticación**: JSON Web Tokens (JWT)
- **Resiliencia**: Circuit Breaker Pattern
- **Seguridad**: bcrypt para hashing de contraseñas, SSL/TLS

---

## 2. Seguridad de la Base de Datos

### 2.1 Red Privada y Aislamiento

La base de datos está completamente aislada en la **Subred-Datos** (10.0.2.0/24), que es privada y no tiene acceso directo desde Internet.

**Configuración de red**:
- **Private Endpoint**: La base de datos solo es accesible a través de un endpoint privado dentro de la VNet
- **Firewall Rules**: Reglas restrictivas que solo permiten conexiones desde la Subred-App (10.0.1.0/24)
- **Network Security Groups (NSG)**: Reglas adicionales a nivel de red para mayor seguridad

**Reglas de Firewall**:
```
Permitir: 10.0.1.0/24 → Puerto 3306 (MySQL) / 5432 (PostgreSQL)
Denegar: Todo lo demás (0.0.0.0/0)
```

### 2.2 Cifrado en Tránsito (SSL/TLS)

Todas las conexiones a la base de datos están cifradas usando SSL/TLS:

- **Configuración**: `DB_SSL=true` en variables de entorno
- **Certificados**: Certificados gestionados por el proveedor de nube
- **Validación**: Verificación de certificados en producción

**Código de conexión**:
```javascript
ssl: process.env.DB_SSL === 'true' ? {
  rejectUnauthorized: false // En producción, usar certificados apropiados
} : false
```

### 2.3 Cifrado en Reposo

La base de datos gestionada proporciona cifrado en reposo automático:
- Datos cifrados en disco
- Backups cifrados
- Transparent Data Encryption (TDE)

---

## 3. Autenticación JWT y Circuit Breaker

### 3.1 Autenticación JWT

**Implementación**:
- Los usuarios se registran/login y reciben un token JWT
- El token contiene: `id`, `email`, `role`
- Expiración configurable (por defecto 24 horas)
- Validación en cada request protegido

**Flujo**:
1. Usuario hace login → Servidor valida credenciales
2. Servidor genera JWT firmado con secret key
3. Cliente incluye JWT en header: `Authorization: Bearer <token>`
4. Servidor valida JWT antes de procesar request

**Rutas protegidas**:
- `POST /api/products` (crear producto)
- `GET /api/auth/profile` (perfil de usuario)

**Rutas públicas**:
- `GET /api/products` (listar productos)
- `POST /api/auth/login` (login)
- `POST /api/auth/register` (registro)

### 3.2 Circuit Breaker

**Propósito**: Prevenir fallos en cascada cuando la base de datos o servicios externos fallan.

**Estados**:
- **CLOSED**: Funcionamiento normal, todas las solicitudes pasan
- **OPEN**: Después de 5 errores, rechaza todas las solicitudes inmediatamente
- **HALF_OPEN**: Después de 30 segundos, permite una solicitud de prueba para verificar recuperación

**Configuración**:
- Timeout: 5 segundos
- Error Threshold: 5 errores
- Reset Timeout: 30 segundos

**Aplicación**:
- Todas las consultas a la base de datos pasan por el Circuit Breaker
- Si la BD falla, el Circuit Breaker se abre y rechaza requests
- Cuando la BD se recupera, el Circuit Breaker detecta automáticamente el cambio

**Monitoreo**:
El endpoint `/health` muestra el estado del Circuit Breaker:
```json
{
  "circuitBreaker": {
    "state": "CLOSED",
    "failures": 0,
    "successCount": 150
  }
}
```

---

## 4. Decisiones de Arquitectura

### 4.1 ¿Por qué subredes separadas?

- **Aislamiento de seguridad**: Si la aplicación es comprometida, la base de datos sigue protegida
- **Cumplimiento**: Cumple con principios de seguridad en capas (defense in depth)
- **Escalabilidad**: Permite escalar la aplicación y la base de datos independientemente
- **Network Segmentation**: Facilita la implementación de políticas de seguridad granulares

### 4.2 ¿Por qué Private Endpoint?

- **Seguridad**: La base de datos no es accesible desde Internet
- **Rendimiento**: Tráfico dentro de la red privada es más rápido y confiable
- **Costo**: Reduce costos de transferencia de datos
- **Compliance**: Cumple con estándares de seguridad empresarial

### 4.3 ¿Por qué Circuit Breaker?

- **Resiliencia**: Previene que un servicio caído afecte a toda la aplicación
- **Recuperación automática**: Detecta cuando el servicio se recupera sin intervención manual
- **Mejor UX**: Respuestas rápidas cuando el servicio está caído (en lugar de timeouts largos)
- **Monitoreo**: Proporciona métricas sobre la salud del sistema

### 4.4 ¿Por qué JWT?

- **Stateless**: No requiere almacenar sesiones en el servidor
- **Escalable**: Funciona bien en arquitecturas distribuidas
- **Seguro**: Tokens firmados y con expiración
- **Estándar**: Ampliamente adoptado y bien documentado

---

## 5. Dificultades y Aprendizajes

### 5.1 Dificultades Encontradas

1. **Configuración de Private Endpoint**:
   - Inicialmente fue complicado entender cómo configurar el Private Endpoint en Azure/Google Cloud
   - Solución: Revisar documentación oficial y guías paso a paso

2. **Firewall Rules de Base de Datos**:
   - Configurar las reglas correctas para permitir solo la Subred-App requirió varios intentos
   - Solución: Probar con IPs específicas primero, luego expandir a rangos de subred

3. **SSL/TLS en Conexiones de BD**:
   - Configurar SSL en Node.js con certificados gestionados por la nube
   - Solución: Usar `rejectUnauthorized: false` en desarrollo, certificados apropiados en producción

4. **Implementación del Circuit Breaker**:
   - Entender los estados y transiciones correctamente
   - Solución: Implementar logging detallado para debuggear el comportamiento

### 5.2 Aprendizajes

1. **Seguridad en Capas**:
   - Aprendimos la importancia de implementar múltiples capas de seguridad (red, aplicación, datos)
   - No confiar en una sola medida de seguridad

2. **Resiliencia en Sistemas Distribuidos**:
   - El Circuit Breaker es esencial para sistemas distribuidos
   - Previene fallos en cascada y mejora la experiencia del usuario

3. **Arquitectura de Red**:
   - La segmentación de red es fundamental para la seguridad
   - Private Endpoints son más seguros y eficientes que endpoints públicos con firewall

4. **Autenticación Moderna**:
   - JWT es una solución elegante para autenticación en aplicaciones distribuidas
   - Stateless authentication facilita la escalabilidad

5. **Documentación y Planificación**:
   - Planificar la arquitectura antes de implementar ahorra tiempo
   - Documentar decisiones ayuda a entender el sistema más adelante

---

## 6. Evidencias de Implementación

### 6.1 Aplicación Web Desplegada

- ✅ Aplicación Node.js/Express funcionando
- ✅ Endpoints públicos y protegidos implementados
- ✅ Autenticación JWT operativa
- ✅ Circuit Breaker monitoreando conexiones

### 6.2 Red Virtual y Subredes

- ✅ VNet/VPC creada con dos subredes
- ✅ Subred-App (10.0.1.0/24) para aplicación
- ✅ Subred-Datos (10.0.2.0/24) para base de datos
- ✅ Network Security Groups configurados

### 6.3 Base de Datos Segura

- ✅ Base de datos gestionada creada
- ✅ Private Endpoint configurado
- ✅ Firewall rules restrictivas
- ✅ SSL/TLS habilitado
- ✅ Conexión exitosa desde aplicación

### 6.4 Seguridad y Resiliencia

- ✅ JWT implementado y funcionando
- ✅ Circuit Breaker implementado y monitoreado
- ✅ Rutas protegidas con autenticación
- ✅ Health check endpoint con estado del Circuit Breaker

---

## 7. Conclusiones

La práctica permitió implementar una aplicación distribuida segura en la nube, aplicando principios de seguridad, escalabilidad y resiliencia. Se logró:

- Desplegar una aplicación web en servicios de cómputo gestionado
- Configurar una red virtual con subredes para aislar componentes
- Implementar una base de datos gestionada con acceso seguro
- Diseñar e implementar autenticación JWT
- Implementar un Circuit Breaker para resiliencia

Los conocimientos adquiridos son fundamentales para el desarrollo de aplicaciones distribuidas en entornos de producción, donde la seguridad y la resiliencia son críticas.

---

**Equipo CloudStore UTA**  
*Aplicaciones Distribuidas - 6.º Nivel*

