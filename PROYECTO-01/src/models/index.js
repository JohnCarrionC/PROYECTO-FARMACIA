import Medicine from './Medicine.js';
import Batch from './Batch.js';
import Customer from './Customer.js';
import Sale from './Sale.js';
import SaleDetail from './SaleDetail.js';

// ==========================================
// 1. RELACIÓN MEDICAMENTO <---> LOTES (BATCHES)
// ==========================================
Medicine.hasMany(Batch, {
  foreignKey: {
    name: 'medicineId',
    field: 'medicine_id',
    allowNull: false
  },
  as: 'batches',
  onDelete: 'CASCADE'
});

Batch.belongsTo(Medicine, {
  foreignKey: {
    name: 'medicineId',
    field: 'medicine_id',
    allowNull: false
  },
  as: 'medicine'
});

// ==========================================
// 2. RELACIÓN CLIENTE / PACIENTE <---> VENTAS
// ==========================================
Customer.hasMany(Sale, {
  foreignKey: {
    name: 'customerId',
    field: 'customer_id',
    allowNull: false
  },
  as: 'sales'
});

Sale.belongsTo(Customer, {
  foreignKey: {
    name: 'customerId',
    field: 'customer_id',
    allowNull: false
  },
  as: 'customer'
});

// ==========================================
// 3. RELACIÓN VENTA <---> DETALLES DE VENTA
// ==========================================
Sale.hasMany(SaleDetail, {
  foreignKey: {
    name: 'saleId',
    field: 'sale_id',
    allowNull: false
  },
  as: 'details',
  onDelete: 'CASCADE'
});

SaleDetail.belongsTo(Sale, {
  foreignKey: {
    name: 'saleId',
    field: 'sale_id',
    allowNull: false
  },
  as: 'sale'
});

// ==========================================
// 4. RELACIÓN MEDICAMENTO <---> DETALLE DE VENTA
// ==========================================
Medicine.hasMany(SaleDetail, {
  foreignKey: {
    name: 'medicineId',
    field: 'medicine_id',
    allowNull: false
  },
  as: 'saleDetails'
});

SaleDetail.belongsTo(Medicine, {
  foreignKey: {
    name: 'medicineId',
    field: 'medicine_id',
    allowNull: false
  },
  as: 'medicine'
});

// ==========================================
// 5. RELACIÓN LOTE <---> DETALLE DE VENTA (TRAZABILIDAD)
// ==========================================
Batch.hasMany(SaleDetail, {
  foreignKey: {
    name: 'batchId',
    field: 'batch_id',
    allowNull: false
  },
  as: 'saleDetails'
});

SaleDetail.belongsTo(Batch, {
  foreignKey: {
    name: 'batchId',
    field: 'batch_id',
    allowNull: false
  },
  as: 'batch'
});

export {
  Medicine,
  Batch,
  Customer,
  Sale,
  SaleDetail
};
