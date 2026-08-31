import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const SaleDetail = sequelize.define('SaleDetail', {
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: { msg: 'La cantidad debe ser un número entero.' },
      min: { args: [1], msg: 'La cantidad debe ser al menos 1.' }
    }
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    field: 'unit_price',
    allowNull: false,
    validate: {
      isDecimal: { msg: 'El precio unitario debe ser decimal.' },
      min: { args: [0], msg: 'El precio unitario no puede ser negativo.' }
    }
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      isDecimal: { msg: 'El subtotal debe ser decimal.' },
      min: { args: [0], msg: 'El subtotal no puede ser negativo.' }
    }
  }
});

export default SaleDetail;
