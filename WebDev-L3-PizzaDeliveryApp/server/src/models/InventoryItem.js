import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['base', 'sauce', 'cheese', 'vegetable'],
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 50,
    },
    threshold: {
      type: Number,
      required: true,
      min: 1,
      default: 20,
    },
    lastAlertSentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

inventoryItemSchema.index({ name: 1, category: 1 }, { unique: true });

export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);
