CREATE DATABASE IF NOT EXISTS `face_app_db`;
USE `face_app_db`;

CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    department VARCHAR(255),
    position VARCHAR(255),
    hire_date DATE,
    face_id JSON,
    face_descriptor TEXT NULL,
    photo_base64 LONGTEXT NULL,
    auth_uid VARCHAR(255) UNIQUE, -- New column for authentication system ID
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS `attendance` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `employee_id` INT NOT NULL,
    `status` ENUM('check_in', 'check_out', 'late', 'absent') NOT NULL,
    `latitude` DECIMAL(10, 8),
    `longitude` DECIMAL(11, 8),
    `timestamp` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `date` DATE NOT NULL,
    FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`)
);

CREATE TABLE IF NOT EXISTS `admin_users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(255),
    `email` VARCHAR(255) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
    `is_active` BOOLEAN DEFAULT TRUE
);