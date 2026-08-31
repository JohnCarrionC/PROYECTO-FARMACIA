import { Op } from 'sequelize';
import { Customer, Sale } from '../models/index.js';

// ==========================================
// 1. OBTENER TODOS LOS CLIENTES / PACIENTES
// ==========================================
export const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { documentNumber: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ];
    }

    const customers = await Customer.findAll({
      where,
      order: [['name', 'ASC']]
    });

    return res.status(200).json(customers);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar clientes/pacientes.',
      error: error.message
    });
  }
};

// ==========================================
// 2. OBTENER CLIENTE POR ID (CON HISTORIAL)
// ==========================================
export const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id, {
      include: [
        {
          model: Sale,
          as: 'sales',
          attributes: ['id', 'receiptNumber', 'saleDate', 'totalAmount', 'status']
        }
      ]
    });

    if (!customer) {
      return res.status(404).json({ message: 'Cliente/Paciente no encontrado.' });
    }

    return res.status(200).json(customer);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar el cliente.',
      error: error.message
    });
  }
};

// ==========================================
// 3. REGISTRAR NUEVO PACIENTE / CLIENTE
// ==========================================
export const createCustomer = async (req, res) => {
  try {
    const { name, documentNumber, email, phone, insuranceProvider, allergies } = req.body;

    if (!name || !documentNumber) {
      return res.status(400).json({
        message: 'El nombre completo y el número de documento (DNI/Cédula) son obligatorios.'
      });
    }

    // Verificar si ya existe el documento
    const existing = await Customer.findOne({ where: { documentNumber } });
    if (existing) {
      return res.status(400).json({
        message: `Ya existe un paciente/cliente con el número de documento ${documentNumber}.`
      });
    }

    const customer = await Customer.create({
      name,
      documentNumber,
      email: email || null,
      phone: phone || null,
      insuranceProvider: insuranceProvider || 'Particular',
      allergies: allergies || null
    });

    return res.status(201).json(customer);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al registrar el cliente/paciente.',
      error: error.message
    });
  }
};

// ==========================================
// 4. ACTUALIZAR CLIENTE
// ==========================================
export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Cliente no encontrado.' });
    }

    const { name, documentNumber, email, phone, insuranceProvider, allergies } = req.body;

    if (documentNumber && documentNumber !== customer.documentNumber) {
      const existing = await Customer.findOne({ where: { documentNumber } });
      if (existing) {
        return res.status(400).json({
          message: `El documento ${documentNumber} ya está en uso por otro cliente.`
        });
      }
    }

    await customer.update({
      name: name ?? customer.name,
      documentNumber: documentNumber ?? customer.documentNumber,
      email: email !== undefined ? email : customer.email,
      phone: phone !== undefined ? phone : customer.phone,
      insuranceProvider: insuranceProvider ?? customer.insuranceProvider,
      allergies: allergies !== undefined ? allergies : customer.allergies
    });

    return res.status(200).json({
      message: 'Cliente actualizado con éxito.',
      customer
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al actualizar el cliente.',
      error: error.message
    });
  }
};

// ==========================================
// 5. ELIMINAR CLIENTE
// ==========================================
export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Cliente no encontrado.' });
    }

    await customer.destroy();
    return res.status(200).json({ message: 'Cliente eliminado correctamente.' });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al eliminar el cliente.',
      error: error.message
    });
  }
};
