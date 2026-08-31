import express from 'express';
import {
  createSale,
  getSales,
  getSaleById,
  cancelSale
} from '../controllers/saleController.js';

const router = express.Router();

router.get('/', getSales);
router.post('/', createSale);
router.get('/:id', getSaleById);
router.put('/:id/cancel', cancelSale);

export default router;
