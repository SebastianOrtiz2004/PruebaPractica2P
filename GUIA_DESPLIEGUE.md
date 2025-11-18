# Guía de Despliegue - CloudStore UTA

## Prerrequisitos

- Cuenta en Azure o Google Cloud Platform
- Acceso a suscripción educativa o trial
- Node.js 16+ instalado localmente (para desarrollo)
- Cliente SQL (MySQL Workbench, DBeaver, etc.)

## Opción 1: Despliegue en Azure

### Paso 1: Crear Red Virtual (VNet)

1. En Azure Portal, ir a **Virtual Networks**
2. Crear nueva VNet:
   - **Nombre**: `cloudstore-uta-vnet`
   - **Address space**: `10.0.0.0/16`
   - **Subscription**: Tu suscripción
   - **Resource Group**: Crear nuevo `cloudstore-uta-rg`
   - **Location**: Seleccionar región cercana

3. Crear **Subred-App**:
   - **Nombre**: `subnet-app`
   - **Address range**: `10.0.1.0/24`

4. Crear **Subred-Datos**:
   - **Nombre**: `subnet-datos`
   - **Address range**: `10.0.2.0/24`

### Paso 2: Crear Base de Datos Gestionada

1. Ir a **Azure Database for MySQL** (o PostgreSQL)
2. Crear servidor:
   - **Nombre**: `cloudstore-uta-db`
   - **Tier**: Basic (para pruebas) o General Purpose
   - **Version**: MySQL 8.0
   - **Storage**: 20 GB mínimo
   - **Backup**: Habilitado

3. Configurar **Networking**:
   - **Public access**: Deshabilitado
   - **Private endpoint**: Habilitado
   - Conectar a VNet: `cloudstore-uta-vnet`
   - Subnet: `subnet-datos`

4. Configurar **Firewall**:
   - Agregar regla: `10.0.1.0/24` (Subred-App)
   - Denegar todo lo demás

5. Habilitar **SSL/TLS**: En configuración de conexión

6. Anotar credenciales:
   - Server name: `cloudstore-uta-db.mysql.database.azure.com`
   - Admin username: `admin@cloudstore-uta-db`
   - Password: (la que configuraste)

### Paso 3: Inicializar Base de Datos

1. Conectar desde una VM en Subred-App o usar Azure Cloud Shell:
```bash
mysql -h cloudstore-uta-db.mysql.database.azure.com \
  -u admin@cloudstore-uta-db \
  -p \
  < scripts/init-database.sql
```

2. O usar cliente SQL con conexión SSL:
   - Host: `cloudstore-uta-db.mysql.database.azure.com`
   - Port: `3306`
   - SSL: Requerido
   - Username: `admin@cloudstore-uta-db`

### Paso 4: Crear App Service

1. Ir a **App Services**
2. Crear nueva Web App:
   - **Nombre**: `cloudstore-uta-app`
   - **Runtime**: Node.js 18 LTS
   - **OS**: Linux
   - **Plan**: Basic B1 (mínimo)

3. Configurar **Networking**:
   - **VNet integration**: Habilitar
   - Conectar a: `cloudstore-uta-vnet`
   - Subnet: `subnet-app`

4. Configurar **Configuration** (Variables de entorno):
```
PORT=3000
NODE_ENV=production
JWT_SECRET=<generar-secret-seguro>
JWT_EXPIRES_IN=24h
DB_HOST=cloudstore-uta-db.mysql.database.azure.com
DB_PORT=3306
DB_USER=admin@cloudstore-uta-db
DB_PASSWORD=<tu-password>
DB_NAME=cloudstore_uta
DB_SSL=true
```

5. Habilitar **HTTPS Only**: En configuración de TLS/SSL

### Paso 5: Desplegar Código

**Opción A: Desde Git**
1. En App Service, ir a **Deployment Center**
2. Conectar repositorio Git
3. Configurar CI/CD

**Opción B: Desde Local**
```bash
# Instalar Azure CLI
az login
az webapp up --name cloudstore-uta-app --resource-group cloudstore-uta-rg
```

**Opción C: ZIP Deploy**
```bash
npm install --production
zip -r deploy.zip . -x "*.git*" "node_modules/.cache/*"
az webapp deployment source config-zip \
  --resource-group cloudstore-uta-rg \
  --name cloudstore-uta-app \
  --src deploy.zip
```

### Paso 6: Verificar Despliegue

1. Acceder a: `https://cloudstore-uta-app.azurewebsites.net`
2. Verificar endpoint `/health`
3. Probar endpoints de API

## Opción 2: Despliegue en Google Cloud Platform

### Paso 1: Crear VPC

```bash
gcloud compute networks create cloudstore-uta-vnet \
  --subnet-mode=custom

gcloud compute networks subnets create subnet-app \
  --network=cloudstore-uta-vnet \
  --range=10.0.1.0/24 \
  --region=us-central1

gcloud compute networks subnets create subnet-datos \
  --network=cloudstore-uta-vnet \
  --range=10.0.2.0/24 \
  --region=us-central1
```

### Paso 2: Crear Cloud SQL

1. En GCP Console, ir a **SQL**
2. Crear instancia:
   - **Instance ID**: `cloudstore-uta-db`
   - **Database version**: MySQL 8.0
   - **Region**: `us-central1`
   - **Machine type**: db-f1-micro (para pruebas)

3. Configurar **Connections**:
   - **Private IP**: Habilitar
   - **VPC**: `cloudstore-uta-vnet`
   - **Authorized networks**: Solo `10.0.1.0/24`

4. Crear base de datos: `cloudstore_uta`
5. Crear usuario y contraseña

### Paso 3: Desplegar en Cloud Run

1. Crear `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

2. Construir y desplegar:
```bash
gcloud builds submit --tag gcr.io/PROJECT_ID/cloudstore-uta
gcloud run deploy cloudstore-uta \
  --image gcr.io/PROJECT_ID/cloudstore-uta \
  --platform managed \
  --region us-central1 \
  --vpc-connector cloudstore-uta-connector \
  --set-env-vars "DB_HOST=PRIVATE_IP,DB_USER=user,DB_PASSWORD=pass,DB_NAME=cloudstore_uta,DB_SSL=true,JWT_SECRET=secret"
```

### Paso 4: Configurar VPC Connector

```bash
gcloud compute networks vpc-access connectors create cloudstore-uta-connector \
  --region=us-central1 \
  --subnet=subnet-app \
  --subnet-project=PROJECT_ID
```

## Verificación Post-Despliegue

### 1. Health Check
```bash
curl https://tu-app.azurewebsites.net/health
```

### 2. Probar Autenticación
```bash
# Registrar usuario
curl -X POST https://tu-app.azurewebsites.net/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test"}'

# Login
curl -X POST https://tu-app.azurewebsites.net/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### 3. Probar Rutas Protegidas
```bash
# Crear producto (requiere token)
curl -X POST https://tu-app.azurewebsites.net/api/products \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Producto Test","price":99.99,"stock":10}'
```

## Troubleshooting

### Error: No se puede conectar a la BD
- Verificar Private Endpoint configurado
- Verificar firewall rules
- Verificar VNet integration en App Service

### Error: Circuit Breaker abierto
- Verificar que la BD esté accesible
- Verificar credenciales
- Revisar logs de App Service

### Error: JWT inválido
- Verificar que `JWT_SECRET` esté configurado
- Verificar formato del token en header

## Costos Estimados (Azure)

- App Service Basic B1: ~$13/mes
- Azure Database for MySQL Basic: ~$25/mes
- VNet: Gratis
- Total: ~$38/mes (para pruebas)

## Limpieza de Recursos

Para eliminar todos los recursos:
```bash
# Azure
az group delete --name cloudstore-uta-rg

# GCP
gcloud sql instances delete cloudstore-uta-db
gcloud run services delete cloudstore-uta
gcloud compute networks delete cloudstore-uta-vnet
```

