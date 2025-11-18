# CloudStore UTA - Aplicación Distribuida Segura

## 📋 Descripción

Aplicación web distribuida para la empresa ficticia "CloudStore UTA", desplegada en la nube (Azure o Google Cloud) con arquitectura segura que incluye:

- Aplicación web en servicio de cómputo gestionado
- Red virtual con subredes (app y datos)
- Base de datos gestionada con acceso seguro
- Autenticación JWT
- Circuit Breaker para resiliencia

## 🏗️ Arquitectura

```
┌─────────────┐
│   Cliente   │
│  (Navegador)│
└──────┬──────┘
       │ HTTPS
       ▼
┌─────────────────────────────────────┐
│      Internet / Load Balancer       │
└──────┬───────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│    VNet/VPC: CloudStore-UTA-VNet    │
│                                     │
│  ┌───────────────────────────────┐ │
│  │   Subred-App (10.0.1.0/24)    │ │
│  │                               │ │
│  │  ┌─────────────────────────┐  │ │
│  │  │  App Service / VM /     │  │ │
│  │  │  Container              │  │ │
│  │  │  (Node.js/Express)      │  │ │
│  │  └─────────────────────────┘  │ │
│  └───────────────────────────────┘ │
│                                     │
│  ┌───────────────────────────────┐ │
│  │  Subred-Datos (10.0.2.0/24)  │ │
│  │                               │ │
│  │  ┌─────────────────────────┐  │ │
│  │  │  Managed Database        │  │ │
│  │  │  (MySQL/PostgreSQL)      │  │ │
│  │  │  - Private Endpoint     │  │ │
│  │  │  - Firewall Rules       │  │ │
│  │  │  - SSL/TLS Enabled      │  │ │
│  │  └─────────────────────────┘  │ │
│  └───────────────────────────────┘ │
└─────────────────────────────────────┘
```

### Componentes

- **Público**: Cliente, Internet, Load Balancer
- **Privado**: Subred-App, Subred-Datos, Base de Datos (Private Endpoint)

## 🚀 Instalación

### Requisitos

- Node.js 16+ 
- Base de datos MySQL/PostgreSQL (gestionada en la nube o Docker)
- Cuenta en Azure o Google Cloud (para producción)

### Pasos

1. **Clonar e instalar dependencias**
```bash
npm install
```

2. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con tus credenciales
```

3. **Inicializar base de datos**

**Opción A: Docker Compose (desarrollo local)**
```bash
docker-compose up -d
```

**Opción B: Base de datos gestionada (producción)**
```bash
mysql -h tu-servidor.mysql.database.azure.com -u admin@servidor -p < scripts/init-database.sql
```

4. **Probar conexión**
```bash
node scripts/test-connection.js
```

5. **Iniciar servidor**
```bash
npm start
# o para desarrollo
npm run dev
```

6. **Acceder al frontend**
Abre tu navegador en: `http://localhost:3000`

## 🔐 Seguridad

### Autenticación JWT

La aplicación usa JSON Web Tokens para autenticación:

1. **Registro/Login**: `POST /api/auth/register` o `POST /api/auth/login`
2. **Obtener token**: El token se devuelve en la respuesta
3. **Usar token**: Incluir en header: `Authorization: Bearer <token>`

**Ejemplo de uso**:
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Usar token para acceder a ruta protegida
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer <tu-token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Producto","price":99.99}'
```

### Circuit Breaker

El Circuit Breaker protege contra fallos en cascada:

- **CLOSED**: Estado normal, todas las solicitudes pasan
- **OPEN**: Después de 5 errores, rechaza todas las solicitudes
- **HALF_OPEN**: Después de 30s, permite una solicitud de prueba

**Estados del Circuit Breaker**:
```
CLOSED → (5 errores) → OPEN → (30s timeout) → HALF_OPEN → (éxito) → CLOSED
                                                      ↓
                                                  (fallo) → OPEN
```

## 📡 API Endpoints

### Públicos
- `GET /` - Información de la API
- `GET /health` - Estado del servicio y Circuit Breaker
- `GET /api/products` - Listar productos
- `GET /api/products/:id` - Obtener producto
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión

### Protegidos (requieren JWT)
- `GET /api/auth/profile` - Perfil del usuario
- `POST /api/products` - Crear producto
- `PUT /api/products/:id` - Actualizar producto
- `DELETE /api/products/:id` - Eliminar producto

## 🗄️ Base de Datos

### Configuración Segura

1. **Private Endpoint**: La BD solo accesible desde la VNet
2. **Firewall Rules**: Restringir acceso por IP/subnet
3. **SSL/TLS**: Conexiones cifradas (habilitar `DB_SSL=true`)

### Estructura

- `users`: Usuarios del sistema
- `products`: Catálogo de productos

## 📦 Despliegue

### Azure App Service

1. Crear App Service Plan
2. Crear Web App (Node.js)
3. Configurar variables de entorno en Configuration
4. Conectar a VNet con Private Endpoint

### Google Cloud Run / App Engine

1. Crear servicio en Cloud Run
2. Configurar VPC Connector
3. Conectar a Cloud SQL con Private IP
4. Configurar secrets en Secret Manager

## 📝 Documentación Adicional

Ver `INFORME_PRACTICA.md` para el informe completo de la práctica.

## 👥 Equipo

Equipo CloudStore UTA - Aplicaciones Distribuidas

