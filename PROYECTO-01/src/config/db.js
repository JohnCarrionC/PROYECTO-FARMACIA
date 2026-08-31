// ==========================================
// 1. IMPORTACIONES DE MÓDULOS
// ==========================================
import mysql from 'mysql2/promise';
import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

// ==========================================
// 2. CONFIGURACIÓN Y VARIABLES DE ENTORNO
// ==========================================
dotenv.config();

const {
  DB_HOST = 'localhost',
  DB_PORT = 3308,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'pharmacy_sales_db'
} = process.env;

// ==========================================
// 3. ASEGURAR EXISTENCIA DE LA BASE DE DATOS
// ==========================================
export const ensureDatabaseExists = async () => {
  try {
    const connection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
    });
    
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await connection.end();
    console.log(`[Database] Base de datos "${DB_NAME}" verificada/creada.`);
  } catch (error) {
    console.error('[Database] Error al verificar/crear la base de datos:', error.message);
    console.error('[Database] Asegúrate de que XAMPP MySQL esté corriendo en el puerto', DB_PORT);
    throw error;
  }
};

// ==========================================
// 4. INICIALIZACIÓN DE CONEXIÓN ORM SEQUELIZE
// ==========================================
const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: 'mysql',
  logging: false, // Desactivado para mantener consola limpia, activar para depurar SQL
  define: {
    timestamps: true,
    underscored: true, // Convierte camelCase a snake_case en la DB (ej. created_at)
  }
});

// ==========================================
// 5. EXPORTACIÓN DEL CLIENTE DE BASE DE DATOS
// ==========================================
export default sequelize;
