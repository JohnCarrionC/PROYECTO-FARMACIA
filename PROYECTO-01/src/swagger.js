import swaggerJSDoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FarmaCare API - Sistema de Ventas y Control de Lotes/Vencimientos de Farmacia',
      version: '1.0.0',
      description: 'API REST farmacéutica con control de inventario FEFO (First Expired, First Out), trazabilidad por lotes, fechas de vencimiento, recetas médicas y transacciones ACID en MySQL (XAMPP).',
      contact: {
        name: 'Departamento de Desarrollo & Sistemas Farmacéuticos',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor Local de Desarrollo',
      },
    ],
    components: {
      schemas: {
        Medicine: {
          type: 'object',
          required: ['name', 'genericName', 'category', 'presentation', 'laboratory', 'price'],
          properties: {
            id: { type: 'integer', description: 'ID autogenerado' },
            name: { type: 'string', example: 'Amoxicilina + Ác. Clavulánico 500/125mg' },
            genericName: { type: 'string', example: 'Amoxicilina / Ácido Clavulánico' },
            category: { type: 'string', example: 'Antibióticos' },
            presentation: { type: 'string', example: 'Caja x 14 Tabletas' },
            laboratory: { type: 'string', example: 'Genfar' },
            price: { type: 'number', format: 'float', example: 34.50 },
            costPrice: { type: 'number', format: 'float', example: 18.00 },
            requiresPrescription: { type: 'boolean', example: true },
            minStockAlert: { type: 'integer', example: 15 },
            barcode: { type: 'string', example: '7750123450012' },
            description: { type: 'string', example: 'Antibiótico de amplio espectro.' },
            totalStock: { type: 'integer', description: 'Calculado: Suma de stock de lotes vigentes' },
            isLowStock: { type: 'boolean' },
            batches: {
              type: 'array',
              items: { $ref: '#/components/schemas/Batch' }
            }
          }
        },
        MedicineInput: {
          type: 'object',
          required: ['name', 'genericName', 'category', 'presentation', 'laboratory', 'price'],
          properties: {
            name: { type: 'string', example: 'Ibuprofeno 400mg Softgel' },
            genericName: { type: 'string', example: 'Ibuprofeno' },
            category: { type: 'string', example: 'Antiinflamatorios' },
            presentation: { type: 'string', example: 'Caja x 30 Cápsulas Blandas' },
            laboratory: { type: 'string', example: 'Bagó' },
            price: { type: 'number', example: 22.50 },
            costPrice: { type: 'number', example: 11.00 },
            requiresPrescription: { type: 'boolean', example: false },
            minStockAlert: { type: 'integer', example: 20 },
            barcode: { type: 'string', example: '7750123450043' },
            description: { type: 'string', example: 'Antiinflamatorio y analgésico rápido' }
          }
        },
        Batch: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            medicineId: { type: 'integer' },
            lotNumber: { type: 'string', example: 'LT-AMX-2401' },
            manufactureDate: { type: 'string', format: 'date', example: '2024-03-10' },
            expiryDate: { type: 'string', format: 'date', example: '2026-10-15' },
            initialQuantity: { type: 'integer', example: 50 },
            currentQuantity: { type: 'integer', example: 12 },
            status: { type: 'string', enum: ['AVAILABLE', 'EXPIRED', 'DEPLETED', 'QUARANTINE'], example: 'AVAILABLE' },
            daysUntilExpiry: { type: 'integer', example: 45 },
            healthStatus: { type: 'string', enum: ['GOOD', 'WARNING', 'CRITICAL', 'EXPIRED'] }
          }
        },
        BatchInput: {
          type: 'object',
          required: ['medicineId', 'lotNumber', 'expiryDate', 'quantity'],
          properties: {
            medicineId: { type: 'integer', example: 1 },
            lotNumber: { type: 'string', example: 'LT-AMX-2601' },
            manufactureDate: { type: 'string', format: 'date', example: '2026-01-10' },
            expiryDate: { type: 'string', format: 'date', example: '2028-01-10' },
            quantity: { type: 'integer', example: 100 },
            notes: { type: 'string', example: 'Lote recibido de distribuidor' }
          }
        },
        Customer: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string', example: 'Lucía Fernández Castillo' },
            documentNumber: { type: 'string', example: '44589214' },
            email: { type: 'string', example: 'lucia.fernandez@gmail.com' },
            phone: { type: 'string', example: '+51 976543210' },
            insuranceProvider: { type: 'string', example: 'Rímac Seguros' },
            allergies: { type: 'string', example: 'Alérgica a la Penicilina' }
          }
        },
        CustomerInput: {
          type: 'object',
          required: ['name', 'documentNumber'],
          properties: {
            name: { type: 'string', example: 'Juan Pérez Mendoza' },
            documentNumber: { type: 'string', example: '72345678' },
            email: { type: 'string', example: 'juan.perez@example.com' },
            phone: { type: 'string', example: '+51 988776655' },
            insuranceProvider: { type: 'string', example: 'EsSalud' },
            allergies: { type: 'string', example: 'Ninguna' }
          }
        },
        SaleItemInput: {
          type: 'object',
          required: ['medicineId', 'quantity'],
          properties: {
            medicineId: { type: 'integer', description: 'ID del medicamento', example: 1 },
            quantity: { type: 'integer', minimum: 1, description: 'Cantidad de unidades', example: 2 },
            batchId: { type: 'integer', description: 'Opcional: ID de lote específico. Si se omite, se aplica FEFO automáticamente', example: 1 }
          }
        },
        SaleInput: {
          type: 'object',
          required: ['customerId', 'items'],
          properties: {
            customerId: { type: 'integer', example: 1 },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/SaleItemInput' }
            },
            paymentMethod: { type: 'string', enum: ['EFECTIVO', 'TARJETA_DEBITO', 'TARJETA_CREDITO', 'TRANSFERENCIA', 'YAPE_PLIN'], example: 'EFECTIVO' },
            prescriptionDoctor: { type: 'string', description: 'Obligatorio si algún medicamento requiere receta médica', example: 'Dr. Roberto Sánchez (CMP: 45892)' },
            prescriptionLicense: { type: 'string', example: 'CMP-45892' },
            notes: { type: 'string', example: 'Venta con receta retenida' }
          }
        },
        SaleDetail: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            quantity: { type: 'integer' },
            unitPrice: { type: 'number', format: 'float' },
            subtotal: { type: 'number', format: 'float' },
            medicine: { $ref: '#/components/schemas/Medicine' },
            batch: { $ref: '#/components/schemas/Batch' }
          }
        },
        Sale: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            receiptNumber: { type: 'string', example: 'BOL-000001' },
            saleDate: { type: 'string', format: 'date-time' },
            paymentMethod: { type: 'string', example: 'EFECTIVO' },
            prescriptionDoctor: { type: 'string' },
            subtotal: { type: 'number', format: 'float' },
            tax: { type: 'number', format: 'float' },
            totalAmount: { type: 'number', format: 'float' },
            status: { type: 'string', example: 'COMPLETED' },
            customer: { $ref: '#/components/schemas/Customer' },
            details: {
              type: 'array',
              items: { $ref: '#/components/schemas/SaleDetail' }
            }
          }
        }
      }
    },
    paths: {
      '/api/medicines': {
        get: {
          tags: ['Medicamentos'],
          summary: 'Listar catálogo de medicamentos con filtros y cálculo de stock activo',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filtrar por categoría' },
            { name: 'genericName', in: 'query', schema: { type: 'string' }, description: 'Filtrar por principio activo' },
            { name: 'requiresPrescription', in: 'query', schema: { type: 'boolean' }, description: 'Filtrar por receta obligatoria' },
            { name: 'lowStock', in: 'query', schema: { type: 'boolean' }, description: 'Filtrar fármacos con stock bajo' },
            { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Búsqueda por nombre, código o laboratorio' }
          ],
          responses: {
            200: {
              description: 'Lista de medicamentos',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Medicine' } } } }
            }
          }
        },
        post: {
          tags: ['Medicamentos'],
          summary: 'Crear nuevo medicamento',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/MedicineInput' } } }
          },
          responses: {
            201: { description: 'Medicamento creado exitosamente' },
            400: { description: 'Datos incompletos o inválidos' }
          }
        }
      },
      '/api/medicines/categories': {
        get: {
          tags: ['Medicamentos'],
          summary: 'Obtener lista de categorías terapéuticas disponibles',
          responses: { 200: { description: 'Arreglo de categorías' } }
        }
      },
      '/api/medicines/{id}': {
        get: {
          tags: ['Medicamentos'],
          summary: 'Obtener medicamento por ID con sus lotes',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: {
            200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Medicine' } } } },
            404: { description: 'No encontrado' }
          }
        },
        put: {
          tags: ['Medicamentos'],
          summary: 'Actualizar información de un medicamento',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/MedicineInput' } } }
          },
          responses: { 200: { description: 'Actualizado con éxito' } }
        },
        delete: {
          tags: ['Medicamentos'],
          summary: 'Eliminar medicamento y sus lotes asociados',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Eliminado correctamente' } }
        }
      },
      '/api/batches': {
        get: {
          tags: ['Lotes & Vencimientos'],
          summary: 'Listar lotes con enriquecimiento de días hasta vencer y semáforo de riesgo',
          parameters: [
            { name: 'medicineId', in: 'query', schema: { type: 'integer' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            200: { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Batch' } } } } }
          }
        },
        post: {
          tags: ['Lotes & Vencimientos'],
          summary: 'Ingresar nuevo lote de fármacos al inventario',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BatchInput' } } }
          },
          responses: {
            201: { description: 'Lote registrado con éxito' }
          }
        }
      },
      '/api/batches/expiring-soon': {
        get: {
          tags: ['Lotes & Vencimientos'],
          summary: 'Obtener lotes que vencerán en los próximos N días (Alerta Sanitaria)',
          parameters: [
            { name: 'days', in: 'query', schema: { type: 'integer', default: 60 }, description: 'Ventana de días hacia el futuro' }
          ],
          responses: { 200: { description: 'Lotes próximos a vencer' } }
        }
      },
      '/api/batches/expired': {
        get: {
          tags: ['Lotes & Vencimientos'],
          summary: 'Listar lotes caducados que deben ser retirados o puestos en cuarentena',
          responses: { 200: { description: 'Lotes vencidos' } }
        }
      },
      '/api/batches/{id}/status': {
        put: {
          tags: ['Lotes & Vencimientos'],
          summary: 'Actualizar estado de un lote (AVAILABLE, EXPIRED, DEPLETED, QUARANTINE)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['AVAILABLE', 'EXPIRED', 'DEPLETED', 'QUARANTINE'] },
                    notes: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: { 200: { description: 'Estado actualizado' } }
        }
      },
      '/api/customers': {
        get: {
          tags: ['Pacientes & Clientes'],
          summary: 'Listar pacientes con soporte de búsqueda por DNI o nombre',
          parameters: [{ name: 'search', in: 'query', schema: { type: 'string' } }],
          responses: { 200: { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Customer' } } } } } }
        },
        post: {
          tags: ['Pacientes & Clientes'],
          summary: 'Registrar nuevo paciente/cliente con DNI y seguro médico',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CustomerInput' } } }
          },
          responses: { 201: { description: 'Paciente registrado' } }
        }
      },
      '/api/customers/{id}': {
        get: {
          tags: ['Pacientes & Clientes'],
          summary: 'Obtener paciente por ID con su historial de compras',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Customer' } } } } }
        },
        put: {
          tags: ['Pacientes & Clientes'],
          summary: 'Modificar datos del paciente',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CustomerInput' } } } },
          responses: { 200: { description: 'Actualizado' } }
        },
        delete: {
          tags: ['Pacientes & Clientes'],
          summary: 'Eliminar paciente',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Eliminado' } }
        }
      },
      '/api/sales': {
        get: {
          tags: ['Ventas & Facturación'],
          summary: 'Consultar historial completo de ventas con desglose por lote y paciente',
          parameters: [
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'customerId', in: 'query', schema: { type: 'integer' } }
          ],
          responses: { 200: { content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Sale' } } } } } }
        },
        post: {
          tags: ['Ventas & Facturación'],
          summary: 'Registrar una venta farmacéutica (Descuento FEFO automático, bloqueo de vencidos y validación de receta)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SaleInput' } } }
          },
          responses: {
            201: { description: 'Venta registrada con boleta generada y stock de lotes actualizado' },
            400: { description: 'Stock insuficiente, lote vencido o falta de receta médica' }
          }
        }
      },
      '/api/sales/{id}': {
        get: {
          tags: ['Ventas & Facturación'],
          summary: 'Obtener detalle completo de una boleta de venta',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Sale' } } } } }
        }
      },
      '/api/sales/{id}/cancel': {
        put: {
          tags: ['Ventas & Facturación'],
          summary: 'Anular una venta y reintegrar automáticamente el stock a los lotes originales',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Venta anulada y stock reintegrado' } }
        }
      },
      '/api/dashboard/stats': {
        get: {
          tags: ['Dashboard & Métricas'],
          summary: 'Obtener métricas consolidadas, KPIs financieros, alertas sanitarias y lotes por vencer',
          responses: {
            200: { description: 'Estadísticas del panel farmacéutico' }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.js']
};

const swaggerSpec = swaggerJSDoc(options);

export default swaggerSpec;
