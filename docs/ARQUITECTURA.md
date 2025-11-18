# Arquitectura de CloudStore UTA

## Diagrama de Arquitectura

```
                    ┌─────────────────┐
                    │   INTERNET      │
                    │   (Público)     │
                    └────────┬────────┘
                             │
                             │ HTTPS (443)
                             │
                    ┌────────▼────────┐
                    │  Load Balancer  │
                    │   (Público)     │
                    └────────┬────────┘
                             │
                             │
        ┌────────────────────┴────────────────────┐
        │                                         │
        │    VNet: cloudstore-uta-vnet           │
        │    CIDR: 10.0.0.0/16                   │
        │    (Privado)                           │
        │                                         │
        │  ┌──────────────────────────────────┐  │
        │  │  Subred-App: 10.0.1.0/24         │  │
        │  │  (Pública dentro de VNet)        │  │
        │  │                                  │  │
        │  │  ┌────────────────────────────┐  │  │
        │  │  │  App Service / VM          │  │  │
        │  │  │  - Node.js/Express         │  │  │
        │  │  │  - Puerto 3000             │  │  │
        │  │  │  - JWT Auth                │  │  │
        │  │  │  - Circuit Breaker         │  │  │
        │  │  └────────────────────────────┘  │  │
        │  └──────────────────────────────────┘  │
        │                                         │
        │  ┌──────────────────────────────────┐  │
        │  │  Subred-Datos: 10.0.2.0/24       │  │
        │  │  (Privada)                       │  │
        │  │                                  │  │
        │  │  ┌────────────────────────────┐  │  │
        │  │  │  Managed Database          │  │  │
        │  │  │  - MySQL/PostgreSQL         │  │  │
        │  │  │  - Private Endpoint         │  │  │
        │  │  │  - Firewall: Solo Subred-App│  │  │
        │  │  │  - SSL/TLS Enabled          │  │  │
        │  │  └────────────────────────────┘  │  │
        │  └──────────────────────────────────┘  │
        │                                         │
        └─────────────────────────────────────────┘
```

## Componentes y Seguridad

### 1. Capa de Aplicación (Subred-App)

**Componente**: App Service / VM / Container
- **Tecnología**: Node.js + Express
- **Acceso**: Público vía Load Balancer
- **Seguridad**:
  - HTTPS obligatorio
  - Autenticación JWT
  - Rate limiting
  - Circuit Breaker para resiliencia

**IP Range**: 10.0.1.0/24

### 2. Capa de Datos (Subred-Datos)

**Componente**: Managed Database (Azure Database for MySQL/PostgreSQL o Cloud SQL)
- **Acceso**: Privado vía Private Endpoint
- **Seguridad**:
  - Solo accesible desde Subred-App
  - Firewall rules restrictivas
  - SSL/TLS en tránsito
  - Cifrado en reposo

**IP Range**: 10.0.2.0/24

### 3. Red Virtual (VNet/VPC)

**Propósito**: Aislar y segmentar recursos
- **Subred-App**: Recibe tráfico público
- **Subred-Datos**: Completamente privada
- **Network Security Groups (NSG)**: Reglas de firewall a nivel de red

## Flujo de Datos

1. **Cliente → Aplicación**:
   - Cliente hace request HTTPS
   - Load Balancer enruta a App Service
   - Aplicación procesa request

2. **Aplicación → Base de Datos**:
   - Aplicación en Subred-App
   - Conexión vía Private Endpoint a Subred-Datos
   - Circuit Breaker monitorea la conexión
   - SSL/TLS cifra la comunicación

3. **Autenticación JWT**:
   - Usuario hace login → recibe JWT
   - JWT se incluye en requests protegidos
   - Servidor valida JWT antes de procesar

## Decisiones de Arquitectura

### ¿Por qué subredes separadas?

- **Aislamiento**: Si la aplicación es comprometida, la BD sigue protegida
- **Compliance**: Cumple con principios de seguridad en capas
- **Escalabilidad**: Permite escalar app y BD independientemente

### ¿Por qué Private Endpoint?

- **Seguridad**: La BD no es accesible desde Internet
- **Rendimiento**: Tráfico dentro de la red privada es más rápido
- **Costo**: Reduce costos de transferencia de datos

### ¿Por qué Circuit Breaker?

- **Resiliencia**: Previene fallos en cascada
- **Recuperación automática**: Detecta cuando el servicio se recupera
- **Mejor UX**: Respuestas rápidas cuando el servicio está caído

## Configuración de Seguridad

### Firewall Rules (Base de Datos)

```
Regla 1: Permitir Subred-App
  Source: 10.0.1.0/24
  Port: 3306 (MySQL) / 5432 (PostgreSQL)
  Action: Allow

Regla 2: Denegar todo lo demás
  Source: 0.0.0.0/0
  Action: Deny
```

### Network Security Groups

**Subred-App**:
- Allow: HTTP (80), HTTPS (443) desde Internet
- Allow: Outbound a Subred-Datos (3306/5432)

**Subred-Datos**:
- Allow: Solo desde Subred-App (3306/5432)
- Deny: Todo lo demás

## Escalabilidad

- **Horizontal**: Múltiples instancias de App Service detrás del Load Balancer
- **Vertical**: Escalar recursos de BD según necesidad
- **Auto-scaling**: Basado en CPU/memoria/requests

