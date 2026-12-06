import mongoose from 'mongoose';

const pizzaVarietySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    tag: {
      type: String,
      default: 'Chef Special',
    },
    isVeg: {
      type: Boolean,
      default: true,
    },
    accentColor: {
      type: String,
      default: '#d9480f',
    },
    ingredients: {
      baseName: String,
      sauceName: String,
      cheeseName: String,
      vegetableNames: [String],
    },
  },
  { timestamps: true }
);

export const PizzaVariety = mongoose.model('PizzaVariety', pizzaVarietySchema);
