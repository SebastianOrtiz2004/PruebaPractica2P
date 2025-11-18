# Dockerfile para CloudStore UTA
FROM node:18-alpine

# Configurar locale y codificación UTF-8
ENV LANG=C.UTF-8
ENV LC_ALL=C.UTF-8

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm ci --only=production

# Copiar código de la aplicación
COPY . .

# Exponer puerto
EXPOSE 3000

# Variables de entorno por defecto (sobrescribir en producción)
ENV NODE_ENV=production
ENV PORT=3000

# Comando para iniciar la aplicación
CMD ["node", "server.js"]

