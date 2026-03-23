// routes/rates.js
import { Router } from 'express';
import { getAllRates, getRatesByBrand } from '../controllers/rates.controller.js';
const router = Router();
router.get('/', getAllRates);
router.get('/:brandId', getRatesByBrand);
export default router;
