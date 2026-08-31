import express from 'express';
import {
  getBatches,
  getBatchesExpiringSoon,
  getExpiredBatches,
  createBatch,
  updateBatchStatus
} from '../controllers/batchController.js';

const router = express.Router();

router.get('/expiring-soon', getBatchesExpiringSoon);
router.get('/expired', getExpiredBatches);
router.get('/', getBatches);
router.post('/', createBatch);
router.put('/:id/status', updateBatchStatus);

export default router;

