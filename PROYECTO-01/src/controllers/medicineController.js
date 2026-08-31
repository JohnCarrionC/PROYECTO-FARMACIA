import { Op } from 'sequelize';
import sequelize from '../config/db.js';
import { Medicine, Batch } from '../models/index.js';

// ==========================================
// 1. OBTENER TODOS LOS MEDICAMENTOS (CON FILTROS Y STOCK)
// ==========================================
export const getMedicines = async (req, res) => {
  try {
    const { category, genericName, requiresPrescription, search, lowStock } = req.query;
    const where = {};

    if (category) {
      where.category = { [Op.like]: `%${category}%` };
    }

    if (genericName) {
      where.genericName = { [Op.like]: `%${genericName}%` };
    }

    if (requiresPrescription !== undefined) {
      where.requiresPrescription = requiresPrescription === 'true' || requiresPrescription === true;
    }

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { genericName: { [Op.like]: `%${search}%` } },
        { laboratory: { [Op.like]: `%${search}%` } },
        { barcode: { [Op.like]: `%${search}%` } }
      ];
    }

    const today = new Date().toISOString().split('T')[0];

    const medicines = await Medicine.findAll({
      where,
      include: [
        {
          model: Batch,
          as: 'batches',
          attributes: ['id', 'lotNumber', 'expiryDate', 'currentQuantity', 'status']
        }
      ],
      order: [['name', 'ASC']]
    });

    // Calcular stock total disponible y estado de vencimientos por medicamento
    const formattedMedicines = medicines.map(med => {
      const plain = med.toJSON();
      
      // Stock disponible = suma de lotes en estado AVAILABLE con fecha de vencimiento futura o igual a hoy
      const validBatches = (plain.batches || []).filter(
        b => b.status === 'AVAILABLE' && b.expiryDate >= today && b.currentQuantity > 0
      );

      const totalStock = validBatches.reduce((acc, b) => acc + b.currentQuantity, 0);
      const expiredBatchesCount = (plain.batches || []).filter(b => b.expiryDate < today && b.currentQuantity > 0).length;

      return {
        ...plain,
        totalStock,
        isLowStock: totalStock <= plain.minStockAlert,
        hasExpiredBatches: expiredBatchesCount > 0,
        activeBatchesCount: validBatches.length
      };
    });

    // Si se solicitó el filtro de stock bajo
    const result = lowStock === 'true'
      ? formattedMedicines.filter(m => m.isLowStock)
      : formattedMedicines;

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al obtener el catálogo de medicamentos.',
      error: error.message
    });
  }
};

// ==========================================
// 2. OBTENER MEDICAMENTO POR ID
// ==========================================
export const getMedicineById = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const medicine = await Medicine.findByPk(req.params.id, {
      include: [
        {
          model: Batch,
          as: 'batches',
          order: [['expiryDate', 'ASC']]
        }
      ]
    });

    if (!medicine) {
      return res.status(404).json({ message: 'Medicamento no encontrado.' });
    }

    const plain = medicine.toJSON();
    const validBatches = (plain.batches || []).filter(
      b => b.status === 'AVAILABLE' && b.expiryDate >= today && b.currentQuantity > 0
    );
    const totalStock = validBatches.reduce((acc, b) => acc + b.currentQuantity, 0);

    return res.status(200).json({
      ...plain,
      totalStock,
      isLowStock: totalStock <= plain.minStockAlert
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar el medicamento.',
      error: error.message
    });
  }
};

// ==========================================
// 3. REGISTRAR NUEVO MEDICAMENTO (OPCIONALMENTE CON LOTE INICIAL)
// ==========================================
export const createMedicine = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      name,
      genericName,
      category,
      presentation,
      laboratory,
      price,
      costPrice,
      requiresPrescription,
      minStockAlert,
      barcode,
      description,
      initialBatch // { lotNumber, manufactureDate, expiryDate, quantity }
    } = req.body;

    if (!name || !genericName || !category || !presentation || !laboratory || price === undefined) {
      await transaction.rollback();
      return res.status(400).json({
        message: 'Los campos nombre, principio activo, categoría, presentación, laboratorio y precio son obligatorios.'
      });
    }

    const medicine = await Medicine.create({
      name,
      genericName,
      category,
      presentation,
      laboratory,
      price: parseFloat(price),
      costPrice: costPrice ? parseFloat(costPrice) : 0.00,
      requiresPrescription: Boolean(requiresPrescription),
      minStockAlert: minStockAlert ? parseInt(minStockAlert) : 10,
      barcode: barcode || null,
      description: description || null
    }, { transaction });

    // Si incluye lote inicial
    if (initialBatch && initialBatch.lotNumber && initialBatch.expiryDate && initialBatch.quantity > 0) {
      await Batch.create({
        medicineId: medicine.id,
        lotNumber: initialBatch.lotNumber,
        manufactureDate: initialBatch.manufactureDate || null,
        expiryDate: initialBatch.expiryDate,
        initialQuantity: parseInt(initialBatch.quantity),
        currentQuantity: parseInt(initialBatch.quantity),
        status: 'AVAILABLE'
      }, { transaction });
    }

    await transaction.commit();

    const created = await Medicine.findByPk(medicine.id, {
      include: [{ model: Batch, as: 'batches' }]
    });

    return res.status(201).json(created);
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      message: 'Error al registrar el medicamento.',
      error: error.message
    });
  }
};

// ==========================================
// 4. ACTUALIZAR MEDICAMENTO
// ==========================================
export const updateMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findByPk(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicamento no encontrado.' });
    }

    const {
      name,
      genericName,
      category,
      presentation,
      laboratory,
      price,
      costPrice,
      requiresPrescription,
      minStockAlert,
      barcode,
      description
    } = req.body;

    await medicine.update({
      name: name ?? medicine.name,
      genericName: genericName ?? medicine.genericName,
      category: category ?? medicine.category,
      presentation: presentation ?? medicine.presentation,
      laboratory: laboratory ?? medicine.laboratory,
      price: price !== undefined ? parseFloat(price) : medicine.price,
      costPrice: costPrice !== undefined ? parseFloat(costPrice) : medicine.costPrice,
      requiresPrescription: requiresPrescription !== undefined ? Boolean(requiresPrescription) : medicine.requiresPrescription,
      minStockAlert: minStockAlert !== undefined ? parseInt(minStockAlert) : medicine.minStockAlert,
      barcode: barcode !== undefined ? barcode : medicine.barcode,
      description: description !== undefined ? description : medicine.description
    });

    return res.status(200).json({
      message: 'Medicamento actualizado con éxito.',
      medicine
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al actualizar el medicamento.',
      error: error.message
    });
  }
};

// ==========================================
// 5. ELIMINAR MEDICAMENTO
// ==========================================
export const deleteMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findByPk(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'Medicamento no encontrado.' });
    }

    await medicine.destroy();
    return res.status(200).json({ message: 'Medicamento y lotes asociados eliminados correctamente.' });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al eliminar el medicamento.',
      error: error.message
    });
  }
};

// ==========================================
// 6. OBTENER CATEGORÍAS TERAPÉUTICAS ÚNICAS
// ==========================================
export const getCategories = async (req, res) => {
  try {
    const categories = await Medicine.findAll({
      attributes: [[sequelize.fn('DISTINCT', sequelize.col('category')), 'category']],
      order: [['category', 'ASC']]
    });
    return res.status(200).json(categories.map(c => c.category));
  } catch (error) {
    return res.status(500).json({
      message: 'Error al obtener las categorías.',
      error: error.message
    });
  }
};

