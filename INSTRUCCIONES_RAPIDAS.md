# Instrucciones Rápidas - CloudStore UTA

## 🚀 Inicio Rápido (Desarrollo Local)

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con tus credenciales
```

### 3. Inicializar base de datos
```bash
# Opción A: MySQL local
mysql -u root -p < scripts/init-database.sql

# Opción B: Docker Compose
docker-compose up -d
```

### 4. Probar conexión
```bash
node scripts/test-connection.js
```

### 5. Iniciar servidor
```bash
npm start
# o para desarrollo con auto-reload
npm run dev
```

### 6. Probar API
- Abrir navegador: http://localhost:3000
- Health check: http://localhost:3000/health
- Usar `examples/test-api.http` para pruebas

## 📋 Checklist de Despliegue en la Nube

### Azure
- [ ] Crear VNet con dos subredes (app y datos)
- [ ] Crear Azure Database for MySQL/PostgreSQL
- [ ] Configurar Private Endpoint
- [ ] Configurar Firewall Rules (solo Subred-App)
- [ ] Habilitar SSL/TLS
- [ ] Crear App Service
- [ ] Configurar VNet Integration
- [ ] Configurar variables de entorno
- [ ] Desplegar código
- [ ] Verificar HTTPS
- [ ] Probar endpoints

### Google Cloud
- [ ] Crear VPC con subredes
- [ ] Crear Cloud SQL
- [ ] Configurar Private IP
- [ ] Configurar Authorized Networks
- [ ] Crear VPC Connector
- [ ] Desplegar en Cloud Run
- [ ] Configurar variables de entorno
- [ ] Verificar despliegue

## 🔍 Verificación Post-Despliegue

### 1. Health Check
```bash
curl https://tu-app.azurewebsites.net/health
```

### 2. Probar Autenticación
```bash
# Registrar
curl -X POST https://tu-app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test"}'

# Login
curl -X POST https://tu-app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### 3. Probar Rutas Protegidas
```bash
curl -X POST https://tu-app/api/products \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Producto","price":99.99}'
```

## 📸 Capturas Necesarias para la Práctica

1. **Diagrama de Arquitectura**
   - Ver: `docs/DIAGRAMA_ARQUITECTURA.txt`
   - Crear en Draw.io o Excalidraw

2. **Panel del Servicio en la Nube**
   - Captura de App Service/VM/Container
   - Mostrar configuración de red

3. **Aplicación en Navegador**
   - Captura de http://tu-app/health
   - Captura de respuesta JSON

4. **VNet/VPC y Subredes**
   - Captura de VNet con subredes
   - Mostrar rangos de IP

5. **Configuración de BD**
   - Captura de Private Endpoint
   - Captura de Firewall Rules
   - Captura de SSL/TLS habilitado

6. **Conexión a BD**
   - Captura de script de prueba
   - Captura de consulta exitosa

7. **Código JWT**
   - Ver: `docs/JWT_IMPLEMENTATION.md`
   - Captura de código relevante

8. **Circuit Breaker**
   - Ver: `docs/CIRCUIT_BREAKER.md`
   - Captura de estado en `/health`

## 📝 Estructura del Informe

1. **Resumen Técnico**
   - Arquitectura y servicios usados
   - Ver: `INFORME_PRACTICA.md` sección 1

2. **Seguridad de BD**
   - Red privada, firewall, SSL
   - Ver: `INFORME_PRACTICA.md` sección 2

3. **JWT y Circuit Breaker**
   - Implementación y uso
   - Ver: `INFORME_PRACTICA.md` sección 3

4. **Decisiones de Arquitectura**
   - Justificación de diseño
   - Ver: `INFORME_PRACTICA.md` sección 4

5. **Dificultades y Aprendizajes**
   - Reflexión personal
   - Ver: `INFORME_PRACTICA.md` sección 5

## 🛠️ Comandos Útiles

### Desarrollo
```bash
npm start          # Iniciar servidor
npm run dev         # Desarrollo con nodemon
node scripts/test-connection.js  # Probar BD
```

### Docker
```bash
docker-compose up -d    # Iniciar servicios
docker-compose down     # Detener servicios
docker-compose logs     # Ver logs
```

### Base de Datos
```bash
# Conectar a MySQL
mysql -h HOST -u USER -p

# Ejecutar script
mysql -h HOST -u USER -p < scripts/init-database.sql
```

## 📚 Documentación Adicional

- **Arquitectura**: `docs/ARQUITECTURA.md`
- **JWT**: `docs/JWT_IMPLEMENTATION.md`
- **Circuit Breaker**: `docs/CIRCUIT_BREAKER.md`
- **Despliegue**: `GUIA_DESPLIEGUE.md`
- **Informe**: `INFORME_PRACTICA.md`

## ⚠️ Troubleshooting

### Error: Cannot connect to database
- Verificar credenciales en `.env`
- Verificar que la BD esté accesible
- Verificar firewall rules
- Verificar Private Endpoint configurado

### Error: Circuit Breaker OPEN
- La BD puede estar caída
- Verificar logs del servidor
- Esperar 30 segundos para recuperación automática

### Error: JWT invalid
- Verificar que `JWT_SECRET` esté configurado
- Verificar formato del token: `Bearer <token>`
- Verificar que el token no haya expirado

