import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['preset', 'custom'],
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    customSelection: {
      baseId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
      baseName: String,
      sauceId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
      sauceName: String,
      cheeseId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
      cheeseName: String,
      vegetableIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' }],
      vegetableNames: [String],
    },
    presetPizzaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PizzaVariety',
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: {
      type: String,
      required: true,
    },
    customerEmail: {
      type: String,
      required: true,
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: '',
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(arr) => arr.length > 0, 'Order must contain at least one item'],
    },
    subtotal: {
      type: Number,
      required: true,
    },
    tax: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'paid',
    },
    razorpayOrderId: {
      type: String,
      required: true,
    },
    razorpayPaymentId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Order Received', 'In Kitchen', 'Sent to Delivery'],
      default: 'Order Received',
    },
    statusHistory: [
      {
        status: String,
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
