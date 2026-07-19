import { Router } from 'express';
import * as categoryService from '../services/categoryService';

const router = Router();

// GET /api/categories
router.get('/', async (_req, res) => {
  const categories = await categoryService.listCategories();
  res.json(categories);
});

// POST /api/categories
router.post('/', async (req, res) => {
  const category = await categoryService.createCategory(req.body.name);
  res.status(201).json(category);
});

export default router;
