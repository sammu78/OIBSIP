import crypto from 'node:crypto';
import express from 'express';
import Razorpay from 'razorpay';
import { InventoryItem } from '../models/InventoryItem.js';
import { PizzaVariety } from '../models/PizzaVariety.js';
import { Order } from '../models/Order.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { checkLowStockAndNotify } from '../services/stockMonitor.js';

const router = express.Router();
const VALID_STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

function hasLiveRazorpayKeys() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

async function resolveOrderItemsAndStock(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Your order cart is empty.');
  }

  const allIngredients = await InventoryItem.find({});
  const byId = new Map(allIngredients.map((i) => [i._id.toString(), i]));
  const byCatAndName = new Map(
    allIngredients.map((i) => [`${i.category}:${i.name}`, i])
  );

  const normalizedItems = [];
  const requiredStock = new Map(); // inventoryId -> qty

  function addRequired(itemDoc, qty) {
    if (!itemDoc) return;
    const key = itemDoc._id.toString();
    requiredStock.set(key, (requiredStock.get(key) || 0) + qty);
  }

  for (const raw of rawItems) {
    const quantity = Math.max(1, Number(raw.quantity || 1));

    if (raw.type === 'preset') {
      const preset = await PizzaVariety.findById(raw.presetPizzaId);
      if (!preset) {
        throw new Error('One of the selected pizza varieties no longer exists.');
      }

      const base = byCatAndName.get(`base:${preset.ingredients?.baseName}`);
      const sauce = byCatAndName.get(`sauce:${preset.ingredients?.sauceName}`);
      const cheese = byCatAndName.get(`cheese:${preset.ingredients?.cheeseName}`);
      addRequired(base, quantity);
      addRequired(sauce, quantity);
      addRequired(cheese, quantity);

      for (const vegName of preset.ingredients?.vegetableNames || []) {
        addRequired(byCatAndName.get(`vegetable:${vegName}`), quantity);
      }

      normalizedItems.push({
        type: 'preset',
        name: preset.name,
        quantity,
        unitPrice: preset.price,
        presetPizzaId: preset._id,
      });
    } else if (raw.type === 'custom') {
      const sel = raw.customSelection || {};
      const base = byId.get(String(sel.baseId || ''));
      const sauce = byId.get(String(sel.sauceId || ''));
      const cheese = byId.get(String(sel.cheeseId || ''));

      if (!base || base.category !== 'base') {
        throw new Error('Please choose a valid pizza base.');
      }
      if (!sauce || sauce.category !== 'sauce') {
        throw new Error('Please choose a valid sauce.');
      }
      if (!cheese || cheese.category !== 'cheese') {
        throw new Error('Please choose a valid cheese.');
      }

      const vegDocs = [];
      for (const vegId of sel.vegetableIds || []) {
        const veg = byId.get(String(vegId));
        if (!veg || veg.category !== 'vegetable') {
          throw new Error('Invalid vegetable selection.');
        }
        vegDocs.push(veg);
      }

      addRequired(base, quantity);
      addRequired(sauce, quantity);
      addRequired(cheese, quantity);
      vegDocs.forEach((v) => addRequired(v, quantity));

      const unitPrice =
        base.price +
        sauce.price +
        cheese.price +
        vegDocs.reduce((sum, v) => sum + v.price, 0);

      normalizedItems.push({
        type: 'custom',
        name: `Custom ${base.name} Pizza`,
        quantity,
        unitPrice,
        customSelection: {
          baseId: base._id,
          baseName: base.name,
          sauceId: sauce._id,
          sauceName: sauce.name,
          cheeseId: cheese._id,
          cheeseName: cheese.name,
          vegetableIds: vegDocs.map((v) => v._id),
          vegetableNames: vegDocs.map((v) => v.name),
        },
      });
    } else {
      throw new Error('Unsupported item type.');
    }
  }

  for (const [id, neededQty] of requiredStock.entries()) {
    const doc = byId.get(id);
    if (!doc || doc.stock < neededQty) {
      throw new Error(
        `Insufficient stock for ${doc ? doc.name : 'an ingredient'} (needed ${neededQty}, available ${doc ? doc.stock : 0}).`
      );
    }
  }

  const subtotal = normalizedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const tax = Math.round(subtotal * 0.05);
  const totalAmount = subtotal + tax;

  return { normalizedItems, requiredStock, subtotal, tax, totalAmount };
}

router.post('/create-razorpay-order', authenticate, async (req, res) => {
  try {
    const { items } = req.body;
    const { subtotal, tax, totalAmount } = await resolveOrderItemsAndStock(items);
    const amountInPaise = Math.round(totalAmount * 100);

    if (hasLiveRazorpayKeys()) {
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });

      const rzpOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
      });

      return res.json({
        mode: 'razorpay-live-test',
        keyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        subtotal,
        tax,
        totalAmount,
      });
    }

    const simulatedOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    return res.json({
      mode: 'razorpay-simulator',
      keyId: 'rzp_test_simulator',
      razorpayOrderId: simulatedOrderId,
      amount: amountInPaise,
      currency: 'INR',
      subtotal,
      tax,
      totalAmount,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message || 'Could not initiate payment.' });
  }
});

router.post('/verify-payment', authenticate, async (req, res) => {
  const decremented = [];

  try {
    const {
      items,
      deliveryAddress,
      phone,
      notes,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      mode,
    } = req.body;

    if (!String(deliveryAddress || '').trim() || !String(phone || '').trim()) {
      return res.status(400).json({ message: 'Delivery address and phone number are required.' });
    }

    if (!razorpayOrderId || !razorpayPaymentId) {
      return res.status(400).json({ message: 'Payment confirmation identifiers are required.' });
    }

    if (hasLiveRazorpayKeys() && mode === 'razorpay-live-test') {
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      if (expectedSig !== razorpaySignature) {
        return res.status(400).json({ message: 'Razorpay payment signature verification failed.' });
      }
    }

    const { normalizedItems, requiredStock, subtotal, tax, totalAmount } =
      await resolveOrderItemsAndStock(items);

    // Atomically decrement inventory for every ingredient used
    for (const [id, qty] of requiredStock.entries()) {
      const updated = await InventoryItem.findOneAndUpdate(
        { _id: id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!updated) {
        throw new Error('An ingredient ran out of stock during checkout. Please review your order.');
      }
      decremented.push({ id, qty });
    }

    const orderCode = `PZ-${Date.now().toString().slice(-6)}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const order = await Order.create({
      orderCode,
      user: req.user._id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      deliveryAddress: String(deliveryAddress).trim(),
      phone: String(phone).trim(),
      notes: String(notes || '').trim(),
      items: normalizedItems,
      subtotal,
      tax,
      totalAmount,
      paymentStatus: 'paid',
      razorpayOrderId,
      razorpayPaymentId,
      status: 'Order Received',
      statusHistory: [{ status: 'Order Received', updatedAt: new Date() }],
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('order:created', order);
      io.to(`user:${req.user._id.toString()}`).emit('order:created', order);
    }

    // Trigger low-stock check immediately after inventory decrement
    await checkLowStockAndNotify(io, false);

    return res.status(201).json({ order });
  } catch (err) {
    // Roll back any stock decrements if order creation failed
    for (const entry of decremented) {
      await InventoryItem.updateOne({ _id: entry.id }, { $inc: { stock: entry.qty } });
    }
    return res.status(409).json({ message: err.message || 'Order placement failed.' });
  }
});

router.get('/my', authenticate, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load your orders.', error: err.message });
  }
});

router.get('/', authenticate, requireRole('admin'), async (_req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load all orders.', error: err.message });
  }
});

router.patch('/:id/status', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.status = status;
    order.statusHistory.push({ status, updatedAt: new Date() });
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${order.user.toString()}`).emit('order:statusUpdated', order);
      io.to('admins').emit('order:statusUpdated', order);
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update order status.', error: err.message });
  }
});

export default router;
