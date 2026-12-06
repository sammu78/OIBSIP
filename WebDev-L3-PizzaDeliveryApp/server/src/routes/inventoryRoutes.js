import express from 'express';
import { InventoryItem } from '../models/InventoryItem.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { checkLowStockAndNotify } from '../services/stockMonitor.js';
import { getEmailAuditLog } from '../services/emailService.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get('/', async (_req, res) => {
  try {
    const items = await InventoryItem.find({}).sort({ category: 1, name: 1 });
    const lowStockItems = items.filter((item) => item.stock < item.threshold);
    return res.json({
      items,
      lowStockCount: lowStockItems.length,
      emailAlerts: getEmailAuditLog(),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch inventory.', error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { stock, threshold, price } = req.body;
    const updates = {};

    if (stock !== undefined) {
      const parsedStock = Number(stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ message: 'Stock must be a non-negative integer.' });
      }
      updates.stock = parsedStock;
    }

    if (threshold !== undefined) {
      const parsedThreshold = Number(threshold);
      if (!Number.isInteger(parsedThreshold) || parsedThreshold < 1) {
        return res.status(400).json({ message: 'Threshold must be an integer >= 1.' });
      }
      updates.threshold = parsedThreshold;
    }

    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ message: 'Price must be >= 0.' });
      }
      updates.price = parsedPrice;
    }

    const updated = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Inventory item not found.' });
    }

    const io = req.app.get('io');
    await checkLowStockAndNotify(io, false);

    return res.json({ item: updated });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update inventory item.', error: err.message });
  }
});

router.post('/check-alerts', async (req, res) => {
  try {
    const io = req.app.get('io');
    const summary = await checkLowStockAndNotify(io, true);
    return res.json({
      lowStockCount: summary.lowItems.length,
      emailSent: summary.emailSent,
      emailAlerts: getEmailAuditLog(),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Alert check failed.', error: err.message });
  }
});

export default router;
