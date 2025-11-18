-- Script de inicialización de base de datos para CloudStore UTA
-- Ejecutar en la base de datos gestionada (MySQL/PostgreSQL)

-- Crear base de datos (si no existe) con codificación UTF-8
CREATE DATABASE IF NOT EXISTS cloudstore_uta 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;
USE cloudstore_uta;

-- Configurar charset para la sesión
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insertar datos de ejemplo
INSERT INTO products (name, description, price, stock) VALUES
('Laptop Dell XPS 15', 'Laptop de alto rendimiento con procesador Intel i7', 1299.99, 10),
('Mouse Logitech MX Master', 'Mouse inalámbrico ergonómico', 89.99, 25),
('Teclado Mecánico RGB', 'Teclado mecánico con iluminación RGB personalizable', 149.99, 15),
('Monitor 4K 27 pulgadas', 'Monitor Ultra HD para trabajo y gaming', 399.99, 8),
('Auriculares Bluetooth', 'Auriculares inalámbricos con cancelación de ruido', 199.99, 20)
ON DUPLICATE KEY UPDATE name=name;

-- Verificar tablas creadas
SELECT 'Base de datos inicializada correctamente' AS status;
SELECT COUNT(*) AS total_products FROM products;
SELECT COUNT(*) AS total_users FROM users;

