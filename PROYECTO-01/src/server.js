// ==========================================
// 1. IMPORTACIONES DE MÓDULOS
// ==========================================
import app from './app.js';
import sequelize, { ensureDatabaseExists } from './config/db.js';
import { seedDatabase } from './utils/seeder.js';
import dotenv from 'dotenv';

// ==========================================
// 2. CONFIGURACIÓN DEL ENTORNO
// ==========================================
dotenv.config();
const PORT = process.env.PORT || 3000;

// ==========================================
// 3. INICIALIZACIÓN DEL SERVIDOR FARMACÉUTICO
// ==========================================
const startServer = async () => {
  try {
    console.log('[Server] Verificando base de datos MySQL...');
    await ensureDatabaseExists();

    console.log('[Server] Sincronizando tablas y relaciones...');
    // Sincroniza modelos con MySQL (force: false para preservar datos)
    await sequelize.sync({ force: false });
    console.log('[Server] Base de datos sincronizada correctamente.');

    // Ejecuta seeder para poblar vademécum, lotes con vencimientos y pacientes
    await seedDatabase();

    // Arranca el servidor Express
    app.listen(PORT, () => {
      console.log(`\n================================================================`);
      console.log(`  🏥 FarmaCare Pro activo en:    http://localhost:${PORT}`);
      console.log(`  📊 Dashboard & POS Web:       http://localhost:${PORT}`);
      console.log(`  📖 Documentación API (Scalar): http://localhost:${PORT}/api-docs`);
      console.log(`================================================================\n`);
    });
  } catch (error) {
    console.error('[Server] Error crítico al iniciar el servidor:', error.message);
    process.exit(1);
  }
};

startServer();
