# Implementación de Autenticación JWT

## Descripción

La aplicación implementa autenticación basada en JSON Web Tokens (JWT) para proteger rutas y recursos.

## Flujo de Autenticación

```
┌─────────┐                    ┌──────────┐                    ┌──────────┐
│ Cliente │                    │  Servidor│                    │   Base   │
│         │                    │          │                    │ Datos    │
└────┬────┘                    └────┬─────┘                    └────┬─────┘
     │                              │                                │
     │  1. POST /api/auth/login     │                                │
     │  {email, password}           │                                │
     ├─────────────────────────────>│                                │
     │                              │  2. Verificar credenciales    │
     │                              ├───────────────────────────────>│
     │                              │<───────────────────────────────┤
     │                              │  3. Generar JWT               │
     │  4. Response con JWT         │                                │
     │<─────────────────────────────┤                                │
     │                              │                                │
     │  5. GET /api/products        │                                │
     │  Authorization: Bearer <JWT> │                                │
     ├─────────────────────────────>│                                │
     │                              │  6. Validar JWT               │
     │                              │  7. Procesar request           │
     │  8. Response con datos       │                                │
     │<─────────────────────────────┤                                │
```

## Implementación en Código

### 1. Generación de Token (middleware/auth.js)

```javascript
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email,
      role: user.role || 'user'
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};
```

**Payload del JWT**:
- `id`: ID del usuario
- `email`: Email del usuario
- `role`: Rol del usuario (user/admin)
- `exp`: Expiración (24 horas por defecto)

### 2. Middleware de Autenticación

```javascript
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido o expirado' });
    }
    req.user = user;
    next();
  });
};
```

### 3. Uso en Rutas

**Ruta pública** (sin autenticación):
```javascript
router.get('/', async (req, res) => {
  // Cualquiera puede acceder
});
```

**Ruta protegida** (requiere JWT):
```javascript
router.post('/', authenticateToken, async (req, res) => {
  // Solo usuarios autenticados pueden acceder
  // req.user contiene la información del usuario
});
```

## Endpoints de Autenticación

### POST /api/auth/register

Registra un nuevo usuario y devuelve un JWT.

**Request**:
```json
{
  "email": "usuario@example.com",
  "password": "password123",
  "name": "Juan Pérez"
}
```

**Response** (201):
```json
{
  "message": "Usuario registrado exitosamente",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "usuario@example.com",
    "name": "Juan Pérez"
  }
}
```

### POST /api/auth/login

Autentica un usuario existente y devuelve un JWT.

**Request**:
```json
{
  "email": "usuario@example.com",
  "password": "password123"
}
```

**Response** (200):
```json
{
  "message": "Login exitoso",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "usuario@example.com",
    "name": "Juan Pérez"
  }
}
```

### GET /api/auth/profile

Obtiene el perfil del usuario autenticado (requiere JWT).

**Headers**:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response** (200):
```json
{
  "user": {
    "id": 1,
    "email": "usuario@example.com",
    "name": "Juan Pérez",
    "role": "user",
    "created_at": "2025-11-18T10:00:00.000Z"
  }
}
```

## Seguridad del JWT

### Mejores Prácticas Implementadas

1. **Secret Key Seguro**: Usar variable de entorno `JWT_SECRET` (no hardcodeado)
2. **Expiración**: Tokens expiran en 24 horas (configurable)
3. **HTTPS**: En producción, siempre usar HTTPS para transmitir tokens
4. **Validación**: Verificar firma y expiración en cada request

### Recomendaciones Adicionales

1. **Refresh Tokens**: Implementar refresh tokens para renovar sin re-login
2. **Blacklist**: Mantener lista de tokens revocados (logout)
3. **Rate Limiting**: Limitar intentos de login
4. **Password Hashing**: Usar bcrypt (ya implementado)

## Ejemplo de Uso con cURL

```bash
# 1. Registrar usuario
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test User"}'

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'

# 3. Usar token para acceder a ruta protegida
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer <token-obtenido>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Producto Test","price":99.99,"stock":10}'

# 4. Obtener perfil
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer <token-obtenido>"
```

## Pseudocódigo del Flujo Completo

```
FUNCIÓN login(email, password):
  SI email o password vacíos:
    RETORNAR error 400
  
  usuario = buscarUsuarioPorEmail(email)
  SI usuario no existe:
    RETORNAR error 401
  
  SI password no coincide:
    RETORNAR error 401
  
  token = generarJWT({
    id: usuario.id,
    email: usuario.email,
    role: usuario.role
  })
  
  RETORNAR { token, user: usuario }

FUNCIÓN protegerRuta(request):
  token = extraerTokenDeHeader(request)
  SI token no existe:
    RETORNAR error 401
  
  usuario = verificarJWT(token)
  SI token inválido o expirado:
    RETORNAR error 403
  
  request.usuario = usuario
  CONTINUAR con el siguiente middleware
```

