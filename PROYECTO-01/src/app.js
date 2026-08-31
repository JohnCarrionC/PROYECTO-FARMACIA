// ==========================================
// 1. IMPORTACIONES DE LIBRERÍAS Y RUTAS
// ==========================================
import express from 'express';
import cors from 'cors';
import { apiReference } from '@scalar/express-api-reference';
import swaggerSpec from './swagger.js';

import medicineRoutes from './routes/medicineRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import saleRoutes from './routes/saleRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();

// ==========================================
// 2. MIDDLEWARES GLOBALES
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Servir archivos estáticos (Frontend Dashboard Farmacéutico)

// ==========================================
// 3. DOCUMENTACIÓN INTERACTIVA (SCALAR API REFERENCE)
// ==========================================

// Endpoint para obtener el esquema OpenAPI en formato JSON puro
app.get('/openapi.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Interfaz moderna de documentación con Scalar
app.use(
  '/api-docs',
  apiReference({
    spec: {
      content: swaggerSpec,
    },
    theme: 'purple',
    pageTitle: 'FarmaCare Pro - Documentación API Interactiva (Scalar)',
    darkMode: true,
  })
);

// ==========================================
// 4. DEFINICIÓN DE RUTAS DE LA API DE FARMACIA
// ==========================================
app.use('/api/medicines', medicineRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Ruta de bienvenida / estado de API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'FarmaCare Pro API - Sistema de Ventas de Farmacia',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// 5. MANEJO DE RUTAS NO ENCONTRADAS Y ERRORES
// ==========================================

// Manejador 404 (Rutas inexistentes)
app.use((req, res, next) => {
  res.status(404).json({ message: 'La ruta solicitada no existe en la API de Farmacia.' });
});

// Manejador global de errores de servidor (500)
app.use((err, req, res, next) => {
  console.error('[Error Global Farmacia App]:', err);
  res.status(500).json({
    message: 'Ocurrió un error inesperado en el servidor farmacéutico.',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// ==========================================
// 6. EXPORTACIÓN DE LA APLICACIÓN
// ==========================================
export default app;
