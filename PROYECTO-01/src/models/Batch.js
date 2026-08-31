import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Batch = sequelize.define('Batch', {
  lotNumber: {
    type: DataTypes.STRING,
    field: 'lot_number',
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El número o código de lote es obligatorio.' }
    }
  },
  manufactureDate: {
    type: DataTypes.DATEONLY,
    field: 'manufacture_date',
    allowNull: true
  },
  expiryDate: {
    type: DataTypes.DATEONLY,
    field: 'expiry_date',
    allowNull: false,
    validate: {
      isDate: { msg: 'La fecha de vencimiento debe ser una fecha válida (YYYY-MM-DD).' },
      notEmpty: { msg: 'La fecha de vencimiento es obligatoria.' }
    }
  },
  initialQuantity: {
    type: DataTypes.INTEGER,
    field: 'initial_quantity',
    allowNull: false,
    validate: {
      isInt: { msg: 'La cantidad inicial debe ser un número entero.' },
      min: { args: [1], msg: 'La cantidad inicial debe ser al menos 1 unidad.' }
    }
  },
  currentQuantity: {
    type: DataTypes.INTEGER,
    field: 'current_quantity',
    allowNull: false,
    validate: {
      isInt: { msg: 'La cantidad disponible debe ser un número entero.' },
      min: { args: [0], msg: 'La cantidad disponible no puede ser negativa.' }
    }
  },
  status: {
    type: DataTypes.ENUM('AVAILABLE', 'EXPIRED', 'DEPLETED', 'QUARANTINE'),
    defaultValue: 'AVAILABLE',
    allowNull: false
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
});

export default Batch;

