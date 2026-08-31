import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Sale = sequelize.define('Sale', {
  receiptNumber: {
    type: DataTypes.STRING(30),
    field: 'receipt_number',
    allowNull: false,
    unique: {
      name: 'unique_receipt_number',
      msg: 'El número de comprobante ya se encuentra registrado.'
    }
  },
  saleDate: {
    type: DataTypes.DATE,
    field: 'sale_date',
    defaultValue: DataTypes.NOW
  },
  paymentMethod: {
    type: DataTypes.ENUM('EFECTIVO', 'TARJETA_DEBITO', 'TARJETA_CREDITO', 'TRANSFERENCIA', 'YAPE_PLIN'),
    field: 'payment_method',
    defaultValue: 'EFECTIVO',
    allowNull: false
  },
  prescriptionDoctor: {
    type: DataTypes.STRING(150),
    field: 'prescription_doctor',
    allowNull: true
  },
  prescriptionLicense: {
    type: DataTypes.STRING(50),
    field: 'prescription_license',
    allowNull: true
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  tax: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    field: 'total_amount',
    allowNull: false,
    validate: {
      isDecimal: { msg: 'El monto total debe ser un número decimal.' },
      min: { args: [0], msg: 'El monto total no puede ser menor a 0.' }
    }
  },
  status: {
    type: DataTypes.ENUM('COMPLETED', 'CANCELLED'),
    defaultValue: 'COMPLETED',
    allowNull: false
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
});

export default Sale;
