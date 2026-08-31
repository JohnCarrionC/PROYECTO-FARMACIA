import { Op } from 'sequelize';
import { Medicine, Batch, Customer, Sale, SaleDetail } from '../models/index.js';

export const getDashboardStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const sixtyDaysLater = new Date();
    sixtyDaysLater.setDate(new Date().getDate() + 60);
    const sixtyDaysStr = sixtyDaysLater.toISOString().split('T')[0];

    // 1. Métricas generales
    const totalMedicines = await Medicine.count();
    const totalPatients = await Customer.count();
    const totalSales = await Sale.count({ where: { status: 'COMPLETED' } });

    const revenueResult = await Sale.sum('totalAmount', { where: { status: 'COMPLETED' } });
    const totalRevenue = revenueResult || 0;

    // 2. Alertas de Lotes
    const expiringBatches = await Batch.findAll({
      where: {
        expiryDate: { [Op.between]: [today, sixtyDaysStr] },
        currentQuantity: { [Op.gt]: 0 },
        status: 'AVAILABLE'
      },
      include: [{ model: Medicine, as: 'medicine', attributes: ['id', 'name', 'presentation', 'category'] }],
      order: [['expiryDate', 'ASC']]
    });

    const expiredBatches = await Batch.findAll({
      where: {
        expiryDate: { [Op.lt]: today },
        currentQuantity: { [Op.gt]: 0 }
      },
      include: [{ model: Medicine, as: 'medicine', attributes: ['id', 'name', 'presentation'] }]
    });

    // 3. Medicamentos con Stock Bajo
    const allMedicines = await Medicine.findAll({
      include: [
        {
          model: Batch,
          as: 'batches',
          where: {
            status: 'AVAILABLE',
            expiryDate: { [Op.gte]: today }
          },
          required: false
        }
      ]
    });

    const lowStockMedicines = allMedicines.filter(med => {
      const availableStock = (med.batches || []).reduce((acc, b) => acc + b.currentQuantity, 0);
      return availableStock <= med.minStockAlert;
    });

    // 4. Últimas 5 ventas
    const recentSales = await Sale.findAll({
      where: { status: 'COMPLETED' },
      include: [
        { model: Customer, as: 'customer', attributes: ['name', 'documentNumber'] },
        {
          model: SaleDetail,
          as: 'details',
          include: [{ model: Medicine, as: 'medicine', attributes: ['name'] }]
        }
      ],
      order: [['saleDate', 'DESC']],
      limit: 5
    });

    return res.status(200).json({
      summary: {
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalMedicines,
        totalPatients,
        totalSales,
        expiringBatchesCount: expiringBatches.length,
        expiredBatchesCount: expiredBatches.length,
        lowStockMedicinesCount: lowStockMedicines.length
      },
      expiringBatches,
      expiredBatches,
      lowStockMedicines: lowStockMedicines.map(m => ({
        id: m.id,
        name: m.name,
        category: m.category,
        minStockAlert: m.minStockAlert,
        currentAvailableStock: (m.batches || []).reduce((acc, b) => acc + b.currentQuantity, 0)
      })),
      recentSales
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al obtener estadísticas del panel de control.',
      error: error.message
    });
  }
};

