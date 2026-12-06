import express from 'express';
import { PizzaVariety } from '../models/PizzaVariety.js';
import { InventoryItem } from '../models/InventoryItem.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const [varieties, ingredients] = await Promise.all([
      PizzaVariety.find({}).sort({ price: 1 }),
      InventoryItem.find({}).sort({ category: 1, price: 1 }),
    ]);

    const builderOptions = {
      bases: ingredients.filter((i) => i.category === 'base'),
      sauces: ingredients.filter((i) => i.category === 'sauce'),
      cheeses: ingredients.filter((i) => i.category === 'cheese'),
      vegetables: ingredients.filter((i) => i.category === 'vegetable'),
    };

    return res.json({ varieties, builderOptions });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load pizza catalog.', error: err.message });
  }
});

export default router;
