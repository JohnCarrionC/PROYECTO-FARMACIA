import { Op } from 'sequelize';
import { Batch, Medicine } from '../models/index.js';

// ==========================================
// 1. LISTAR TODOS LOS LOTES CON FILTROS
// ==========================================
export const getBatches = async (req, res) => {
  try {
    const { medicineId, status, search } = req.query;
    const where = {};

    if (medicineId) {
      where.medicineId = medicineId;
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.lotNumber = { [Op.like]: `%${search}%` };
    }

    const today = new Date().toISOString().split('T')[0];

    const batches = await Batch.findAll({
      where,
      include: [
        {
          model: Medicine,
          as: 'medicine',
          attributes: ['id', 'name', 'genericName', 'category', 'laboratory', 'presentation', 'price']
        }
      ],
      order: [['expiryDate', 'ASC']]
    });

    const enrichedBatches = batches.map(batch => {
      const b = batch.toJSON();
      const expiryDateObj = new Date(b.expiryDate);
      const todayObj = new Date(today);
      const diffTime = expiryDateObj - todayObj;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let healthStatus = 'GOOD'; // > 90 días
      if (diffDays < 0) {
        healthStatus = 'EXPIRED'; // Vencido
      } else if (diffDays <= 30) {
        healthStatus = 'CRITICAL'; // Vence en menos de 30 días
      } else if (diffDays <= 90) {
        healthStatus = 'WARNING'; // Vence en menos de 90 días
      }

      return {
        ...b,
        daysUntilExpiry: diffDays,
        healthStatus,
        isExpired: diffDays < 0
      };
    });

    return res.status(200).json(enrichedBatches);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar los lotes.',
      error: error.message
    });
  }
};

// ==========================================
// 2. OBTENER LOTES PRÓXIMOS A VENCER (ALERTA SANITARIA)
// ==========================================
export const getBatchesExpiringSoon = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 60; // Por defecto 60 días
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const futureDate = new Date();
    futureDate.setDate(today.getDate() + days);
    const futureDateStr = futureDate.toISOString().split('T')[0];

    const batches = await Batch.findAll({
      where: {
        expiryDate: {
          [Op.between]: [todayStr, futureDateStr]
        },
        currentQuantity: {
          [Op.gt]: 0
        },
        status: 'AVAILABLE'
      },
      include: [
        {
          model: Medicine,
          as: 'medicine',
          attributes: ['id', 'name', 'genericName', 'category', 'laboratory', 'presentation', 'price']
        }
      ],
      order: [['expiryDate', 'ASC']]
    });

    const result = batches.map(batch => {
      const b = batch.toJSON();
      const expiryDateObj = new Date(b.expiryDate);
      const diffTime = expiryDateObj - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...b,
        daysUntilExpiry: diffDays,
        healthStatus: diffDays <= 30 ? 'CRITICAL' : 'WARNING'
      };
    });

    return res.status(200).json({
      daysWindow: days,
      count: result.length,
      batches: result
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar lotes próximos a vencer.',
      error: error.message
    });
  }
};

// ==========================================
// 3. OBTENER LOTES VENCIDOS (PARA RETIRO/CUARENTENA)
// ==========================================
export const getExpiredBatches = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const batches = await Batch.findAll({
      where: {
        [Op.or]: [
          { expiryDate: { [Op.lt]: today } },
          { status: 'EXPIRED' }
        ],
        currentQuantity: {
          [Op.gt]: 0
        }
      },
      include: [
        {
          model: Medicine,
          as: 'medicine',
          attributes: ['id', 'name', 'genericName', 'category', 'laboratory']
        }
      ],
      order: [['expiryDate', 'DESC']]
    });

    return res.status(200).json({
      count: batches.length,
      batches
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar lotes vencidos.',
      error: error.message
    });
  }
};

// ==========================================
// 4. REGISTRAR NUEVO LOTE DE MEDICAMENTO
// ==========================================
export const createBatch = async (req, res) => {
  try {
    const { medicineId, lotNumber, manufactureDate, expiryDate, quantity, notes } = req.body;

    if (!medicineId || !lotNumber || !expiryDate || !quantity) {
      return res.status(400).json({
        message: 'Los campos medicineId, lotNumber, expiryDate y quantity son obligatorios.'
      });
    }

    // Verificar que el medicamento exista
    const medicine = await Medicine.findByPk(medicineId);
    if (!medicine) {
      return res.status(404).json({ message: 'El medicamento especificado no existe.' });
    }

    // Verificar que la fecha de vencimiento sea válida
    const today = new Date().toISOString().split('T')[0];
    const initialStatus = expiryDate < today ? 'EXPIRED' : 'AVAILABLE';

    const batch = await Batch.create({
      medicineId,
      lotNumber,
      manufactureDate: manufactureDate || null,
      expiryDate,
      initialQuantity: parseInt(quantity),
      currentQuantity: parseInt(quantity),
      status: initialStatus,
      notes: notes || null
    });

    const responseBatch = await Batch.findByPk(batch.id, {
      include: [{ model: Medicine, as: 'medicine' }]
    });

    return res.status(201).json(responseBatch);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al registrar el lote de medicamentos.',
      error: error.message
    });
  }
};

// ==========================================
// 5. CAMBIAR ESTADO DE LOTE (EJ. CUARENTENA / RETIRO)
// ==========================================
export const updateBatchStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['AVAILABLE', 'EXPIRED', 'DEPLETED', 'QUARANTINE'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: `Estado inválido. Los estados permitidos son: ${validStatuses.join(', ')}.`
      });
    }

    const batch = await Batch.findByPk(id);
    if (!batch) {
      return res.status(404).json({ message: 'Lote no encontrado.' });
    }

    await batch.update({
      status: status || batch.status,
      notes: notes !== undefined ? notes : batch.notes
    });

    return res.status(200).json({
      message: 'Estado del lote actualizado exitosamente.',
      batch
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al actualizar el lote.',
      error: error.message
    });
  }
};

