import { Op } from 'sequelize';
import sequelize from '../config/db.js';
import { Sale, SaleDetail, Medicine, Batch, Customer } from '../models/index.js';

// ==========================================
// 1. REGISTRAR VENTA FARMACÉUTICA (TRANSACCIÓN ACID + ALGORITMO FEFO)
// ==========================================
export const createSale = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const {
      customerId,
      items,
      paymentMethod = 'EFECTIVO',
      prescriptionDoctor,
      prescriptionLicense,
      notes
    } = req.body;

    // Validar cliente
    if (!customerId) {
      await transaction.rollback();
      return res.status(400).json({ message: 'El ID del cliente/paciente es obligatorio.' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Debe incluir al menos un medicamento en la venta.' });
    }

    const customer = await Customer.findByPk(customerId, { transaction });
    if (!customer) {
      await transaction.rollback();
      return res.status(404).json({ message: 'El cliente/paciente especificado no existe.' });
    }

    const today = new Date().toISOString().split('T')[0];
    const saleDetailsToCreate = [];
    let grandTotal = 0;
    let requiresPrescriptionEncountered = false;

    // Procesar cada ítem del carrito
    for (const item of items) {
      const { medicineId, quantity, batchId } = item;
      const requestedQty = parseInt(quantity);

      if (!medicineId || !requestedQty || requestedQty <= 0) {
        await transaction.rollback();
        return res.status(400).json({
          message: 'Cada ítem debe tener un medicineId válido y una cantidad mayor a 0.'
        });
      }

      // Buscar el medicamento con bloqueo de fila
      const medicine = await Medicine.findByPk(medicineId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!medicine) {
        await transaction.rollback();
        return res.status(404).json({ message: `El medicamento con ID ${medicineId} no existe.` });
      }

      // Verificar si requiere receta médica
      if (medicine.requiresPrescription) {
        requiresPrescriptionEncountered = true;
      }

      const unitPrice = parseFloat(medicine.price);

      // CASO A: Lote específico seleccionado por el usuario
      if (batchId) {
        const batch = await Batch.findOne({
          where: { id: batchId, medicineId },
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!batch) {
          await transaction.rollback();
          return res.status(404).json({
            message: `El lote con ID ${batchId} no pertenece al medicamento "${medicine.name}".`
          });
        }

        // Control Sanitario: Lote vencido
        if (batch.expiryDate < today) {
          await transaction.rollback();
          return res.status(400).json({
            message: `Acción bloqueada: El lote "${batch.lotNumber}" de "${medicine.name}" venció el ${batch.expiryDate}. Está prohibida la venta de fármacos caducados.`
          });
        }

        if (batch.status !== 'AVAILABLE' || batch.currentQuantity < requestedQty) {
          await transaction.rollback();
          return res.status(400).json({
            message: `Stock insuficiente en el lote "${batch.lotNumber}". Disponible: ${batch.currentQuantity}, Solicitado: ${requestedQty}.`
          });
        }

        const subtotal = Math.round(requestedQty * unitPrice * 100) / 100;
        grandTotal += subtotal;

        // Descontar del lote
        const newQty = batch.currentQuantity - requestedQty;
        await batch.update({
          currentQuantity: newQty,
          status: newQty === 0 ? 'DEPLETED' : 'AVAILABLE'
        }, { transaction });

        saleDetailsToCreate.push({
          medicineId,
          batchId: batch.id,
          quantity: requestedQty,
          unitPrice,
          subtotal
        });

      } else {
        // CASO B: Algoritmo FEFO Automático (First Expired, First Out)
        // Buscar lotes vigentes ordenados por fecha de vencimiento más próxima
        const availableBatches = await Batch.findAll({
          where: {
            medicineId,
            status: 'AVAILABLE',
            expiryDate: { [Op.gte]: today },
            currentQuantity: { [Op.gt]: 0 }
          },
          order: [['expiryDate', 'ASC']],
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        const totalAvailable = availableBatches.reduce((acc, b) => acc + b.currentQuantity, 0);

        if (totalAvailable < requestedQty) {
          await transaction.rollback();
          return res.status(400).json({
            message: `Stock disponible insuficiente para "${medicine.name}". Solicitado: ${requestedQty}, Disponible no vencido: ${totalAvailable}.`
          });
        }

        let pendingQty = requestedQty;

        for (const batch of availableBatches) {
          if (pendingQty <= 0) break;

          const qtyToTake = Math.min(batch.currentQuantity, pendingQty);
          const detailSubtotal = Math.round(qtyToTake * unitPrice * 100) / 100;
          grandTotal += detailSubtotal;

          // Descontar del lote
          const updatedQty = batch.currentQuantity - qtyToTake;
          await batch.update({
            currentQuantity: updatedQty,
            status: updatedQty === 0 ? 'DEPLETED' : 'AVAILABLE'
          }, { transaction });

          saleDetailsToCreate.push({
            medicineId,
            batchId: batch.id,
            quantity: qtyToTake,
            unitPrice,
            subtotal: detailSubtotal
          });

          pendingQty -= qtyToTake;
        }
      }
    }

    // Si algún fármaco requería receta médica y no se suministró el nombre del médico
    if (requiresPrescriptionEncountered && !prescriptionDoctor) {
      await transaction.rollback();
      return res.status(400).json({
        message: 'La orden contiene medicamentos bajo receta médica obligatoria. Debe ingresar el nombre del médico tratante (prescriptionDoctor).'
      });
    }

    // Calcular desglose de impuestos (IGV 18%)
    const subtotalWithoutTax = Math.round((grandTotal / 1.18) * 100) / 100;
    const taxAmount = Math.round((grandTotal - subtotalWithoutTax) * 100) / 100;

    // Generar correlativo de Boleta/Factura
    const saleCount = await Sale.count({ transaction });
    const receiptNumber = `BOL-${String(saleCount + 1).padStart(6, '0')}`;

    // Crear cabecera de la venta
    const sale = await Sale.create({
      receiptNumber,
      customerId,
      saleDate: new Date(),
      paymentMethod,
      prescriptionDoctor: prescriptionDoctor || null,
      prescriptionLicense: prescriptionLicense || null,
      subtotal: subtotalWithoutTax,
      tax: taxAmount,
      totalAmount: grandTotal,
      status: 'COMPLETED',
      notes: notes || null
    }, { transaction });

    // Asignar saleId a cada detalle y crearlos
    for (const detail of saleDetailsToCreate) {
      detail.saleId = sale.id;
    }

    await SaleDetail.bulkCreate(saleDetailsToCreate, { transaction });

    // Confirmar la transacción
    await transaction.commit();

    // Recuperar venta completa con relaciones
    const completedSale = await Sale.findByPk(sale.id, {
      include: [
        { model: Customer, as: 'customer' },
        {
          model: SaleDetail,
          as: 'details',
          include: [
            { model: Medicine, as: 'medicine' },
            { model: Batch, as: 'batch' }
          ]
        }
      ]
    });

    return res.status(201).json(completedSale);
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      message: 'Error al procesar la venta en la farmacia.',
      error: error.message
    });
  }
};

// ==========================================
// 2. LISTAR HISTORIAL DE VENTAS
// ==========================================
export const getSales = async (req, res) => {
  try {
    const { startDate, endDate, customerId, paymentMethod } = req.query;
    const where = {};

    if (customerId) {
      where.customerId = customerId;
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    if (startDate && endDate) {
      where.saleDate = {
        [Op.between]: [new Date(startDate), new Date(endDate + 'T23:59:59')]
      };
    }

    const sales = await Sale.findAll({
      where,
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'documentNumber', 'insuranceProvider'] },
        {
          model: SaleDetail,
          as: 'details',
          include: [
            { model: Medicine, as: 'medicine', attributes: ['id', 'name', 'genericName', 'category', 'presentation'] },
            { model: Batch, as: 'batch', attributes: ['id', 'lotNumber', 'expiryDate'] }
          ]
        }
      ],
      order: [['saleDate', 'DESC']]
    });

    return res.status(200).json(sales);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar el historial de ventas.',
      error: error.message
    });
  }
};

// ==========================================
// 3. OBTENER VENTA POR ID (BOLETA FARMACÉUTICA DETALLADA)
// ==========================================
export const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer' },
        {
          model: SaleDetail,
          as: 'details',
          include: [
            { model: Medicine, as: 'medicine' },
            { model: Batch, as: 'batch' }
          ]
        }
      ]
    });

    if (!sale) {
      return res.status(404).json({ message: 'Comprobante de venta no encontrado.' });
    }

    return res.status(200).json(sale);
  } catch (error) {
    return res.status(500).json({
      message: 'Error al consultar la venta.',
      error: error.message
    });
  }
};

// ==========================================
// 4. ANULAR VENTA Y REINTEGRAR LOTES
// ==========================================
export const cancelSale = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    const sale = await Sale.findByPk(id, {
      include: [{ model: SaleDetail, as: 'details' }],
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!sale) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Venta no encontrada.' });
    }

    if (sale.status === 'CANCELLED') {
      await transaction.rollback();
      return res.status(400).json({ message: 'La venta ya se encuentra anulada.' });
    }

    // Reintegrar stock a cada lote
    for (const detail of sale.details) {
      const batch = await Batch.findByPk(detail.batchId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (batch) {
        const restoredQty = batch.currentQuantity + detail.quantity;
        await batch.update({
          currentQuantity: restoredQty,
          status: batch.status === 'DEPLETED' ? 'AVAILABLE' : batch.status
        }, { transaction });
      }
    }

    await sale.update({ status: 'CANCELLED' }, { transaction });

    await transaction.commit();

    return res.status(200).json({
      message: `La venta ${sale.receiptNumber} ha sido anulada exitosamente y el inventario de lotes fue reintegrado.`
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      message: 'Error al anular la venta.',
      error: error.message
    });
  }
};
