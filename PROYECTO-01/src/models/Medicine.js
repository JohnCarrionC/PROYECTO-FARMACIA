import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Medicine = sequelize.define('Medicine', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El nombre comercial del medicamento no puede estar vacío.' }
    }
  },
  genericName: {
    type: DataTypes.STRING,
    field: 'generic_name',
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El principio activo (nombre genérico) es obligatorio.' }
    }
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'La categoría terapéutica no puede estar vacía.' }
    }
  },
  presentation: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'La presentación farmacéutica es obligatoria.' }
    }
  },
  laboratory: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El laboratorio farmacéutico es obligatorio.' }
    }
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      isDecimal: { msg: 'El precio debe ser un número decimal válido.' },
      min: { args: [0], msg: 'El precio no puede ser menor a 0.' }
    }
  },
  costPrice: {
    type: DataTypes.DECIMAL(10, 2),
    field: 'cost_price',
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      min: { args: [0], msg: 'El costo no puede ser menor a 0.' }
    }
  },
  requiresPrescription: {
    type: DataTypes.BOOLEAN,
    field: 'requires_prescription',
    allowNull: false,
    defaultValue: false
  },
  minStockAlert: {
    type: DataTypes.INTEGER,
    field: 'min_stock_alert',
    allowNull: false,
    defaultValue: 10,
    validate: {
      isInt: { msg: 'El stock mínimo debe ser un número entero.' },
      min: { args: [0], msg: 'El stock mínimo no puede ser menor a 0.' }
    }
  },
  barcode: {
    type: DataTypes.STRING,
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
});

export default Medicine;

