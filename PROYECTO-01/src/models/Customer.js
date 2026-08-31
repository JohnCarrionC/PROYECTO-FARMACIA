import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Customer = sequelize.define('Customer', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'El nombre completo del cliente/paciente no puede estar vacío.' }
    }
  },
  documentNumber: {
    type: DataTypes.STRING(20),
    field: 'document_number',
    allowNull: false,
    unique: {
      name: 'unique_document_number',
      msg: 'Ya existe un cliente registrado con este número de documento (DNI/Cédula).'
    },
    validate: {
      notEmpty: { msg: 'El número de documento (DNI/Cédula) es obligatorio.' }
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      isEmail: { msg: 'Debe ingresar un formato de correo electrónico válido.' }
    }
  },
  phone: {
    type: DataTypes.STRING(30),
    allowNull: true
  },
  insuranceProvider: {
    type: DataTypes.STRING(50),
    field: 'insurance_provider',
    allowNull: false,
    defaultValue: 'Particular'
  },
  allergies: {
    type: DataTypes.TEXT,
    allowNull: true
  }
});

export default Customer;
