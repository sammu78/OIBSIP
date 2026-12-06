import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { PizzaVariety } from '../models/PizzaVariety.js';

const INVENTORY_SEED = [
  // 5 Pizza Bases
  { name: 'Classic Hand-Tossed', category: 'base', description: 'Soft airy crust baked golden on stone deck', price: 120, stock: 35, threshold: 20 },
  { name: 'New York Thin Crust', category: 'base', description: 'Crisp foldable artisan crust', price: 130, stock: 28, threshold: 20 },
  { name: 'Cheese Burst Pan', category: 'base', description: 'Molten mozzarella-stuffed pan crust', price: 170, stock: 22, threshold: 20 },
  { name: 'Whole Wheat Artisan', category: 'base', description: 'Stone-ground multigrain wholesome crust', price: 140, stock: 30, threshold: 20 },
  { name: 'Gluten-Free Cauliflower', category: 'base', description: 'Light herb-seasoned gluten-free base', price: 165, stock: 24, threshold: 20 },

  // 5 Sauces
  { name: 'San Marzano Marinara', category: 'sauce', description: 'Slow-simmered crushed tomato & oregano', price: 45, stock: 45, threshold: 20 },
  { name: 'Garlic Parmesan Alfredo', category: 'sauce', description: 'Velvety roasted garlic cream sauce', price: 60, stock: 40, threshold: 20 },
  { name: 'Spicy Arrabbiata', category: 'sauce', description: 'Calabrian chili infused tangy red sauce', price: 55, stock: 38, threshold: 20 },
  { name: 'Smoky Chipotle BBQ', category: 'sauce', description: 'Sweet hickory-smoked glaze with chili warmth', price: 60, stock: 34, threshold: 20 },
  { name: 'Genovese Basil Pesto', category: 'sauce', description: 'Fresh basil, pine nut & extra-virgin olive oil', price: 70, stock: 30, threshold: 20 },

  // 4 Cheeses
  { name: 'Fresh Mozzarella', category: 'cheese', description: 'Creamy stretched fior di latte', price: 70, stock: 50, threshold: 20 },
  { name: 'Aged Sharp Cheddar', category: 'cheese', description: 'Rich golden mature cheddar blend', price: 80, stock: 36, threshold: 20 },
  { name: 'Buffalo Burrata', category: 'cheese', description: 'Delicate artisanal stracciatella finish', price: 110, stock: 26, threshold: 20 },
  { name: 'Plant-Based Mozzarella', category: 'cheese', description: '100% dairy-free meltable cashew mozzarella', price: 95, stock: 28, threshold: 20 },

  // 8 Vegetables
  { name: 'Bell Peppers', category: 'vegetable', description: 'Crisp tri-colour roasted bell peppers', price: 30, stock: 55, threshold: 20 },
  { name: 'Red Onions', category: 'vegetable', description: 'Sweet caramelized red onion rings', price: 25, stock: 60, threshold: 20 },
  { name: 'Button Mushrooms', category: 'vegetable', description: 'Herb-sauteed fresh button mushrooms', price: 40, stock: 45, threshold: 20 },
  { name: 'Kalamata Olives', category: 'vegetable', description: 'Briny Mediterranean sliced olives', price: 40, stock: 42, threshold: 20 },
  { name: 'Jalapenos', category: 'vegetable', description: 'Zesty pickled green jalapeno slices', price: 30, stock: 50, threshold: 20 },
  { name: 'Sweet Corn', category: 'vegetable', description: 'Char-roasted golden sweet corn kernels', price: 25, stock: 55, threshold: 20 },
  { name: 'Baby Spinach', category: 'vegetable', description: 'Tender organic baby spinach leaves', price: 35, stock: 40, threshold: 20 },
  { name: 'Cherry Tomatoes', category: 'vegetable', description: 'Blistered vine-ripened cherry tomatoes', price: 35, stock: 44, threshold: 20 },
];

const PIZZA_VARIETIES_SEED = [
  {
    name: 'Margherita Classica',
    description: 'Hand-tossed crust layered with San Marzano marinara, fresh mozzarella, cherry tomatoes, and sweet basil.',
    price: 299,
    tag: 'Bestseller',
    isVeg: true,
    accentColor: '#e03131',
    ingredients: {
      baseName: 'Classic Hand-Tossed',
      sauceName: 'San Marzano Marinara',
      cheeseName: 'Fresh Mozzarella',
      vegetableNames: ['Cherry Tomatoes', 'Baby Spinach'],
    },
  },
  {
    name: 'Fiery Farmhouse',
    description: 'Crisp New York crust with spicy arrabbiata, aged cheddar, bell peppers, red onions, and jalapenos.',
    price: 379,
    tag: 'Spicy Hit',
    isVeg: true,
    accentColor: '#d9480f',
    ingredients: {
      baseName: 'New York Thin Crust',
      sauceName: 'Spicy Arrabbiata',
      cheeseName: 'Aged Sharp Cheddar',
      vegetableNames: ['Bell Peppers', 'Red Onions', 'Jalapenos'],
    },
  },
  {
    name: 'Truffle Mushroom Alfredo',
    description: 'Whole wheat artisan base topped with creamy garlic parmesan alfredo, burrata, mushrooms, and baby spinach.',
    price: 429,
    tag: 'Chef Special',
    isVeg: true,
    accentColor: '#5c940d',
    ingredients: {
      baseName: 'Whole Wheat Artisan',
      sauceName: 'Garlic Parmesan Alfredo',
      cheeseName: 'Buffalo Burrata',
      vegetableNames: ['Button Mushrooms', 'Baby Spinach'],
    },
  },
  {
    name: 'Smoky BBQ Fiesta',
    description: 'Molten cheese burst pan crust glazed with chipotle BBQ sauce, sweet corn, bell peppers, and red onions.',
    price: 449,
    tag: 'Cheese Burst',
    isVeg: true,
    accentColor: '#e67700',
    ingredients: {
      baseName: 'Cheese Burst Pan',
      sauceName: 'Smoky Chipotle BBQ',
      cheeseName: 'Fresh Mozzarella',
      vegetableNames: ['Sweet Corn', 'Bell Peppers', 'Red Onions'],
    },
  },
  {
    name: 'Mediterranean Pesto Harvest',
    description: 'Stone-baked Genovese basil pesto with Kalamata olives, cherry tomatoes, mushrooms, and fresh mozzarella.',
    price: 399,
    tag: 'Artisan',
    isVeg: true,
    accentColor: '#2b8a3e',
    ingredients: {
      baseName: 'New York Thin Crust',
      sauceName: 'Genovese Basil Pesto',
      cheeseName: 'Fresh Mozzarella',
      vegetableNames: ['Kalamata Olives', 'Cherry Tomatoes', 'Button Mushrooms'],
    },
  },
  {
    name: 'Vegan Garden Crisp',
    description: 'Gluten-free cauliflower base with marinara, plant-based mozzarella, spinach, bell peppers, and sweet corn.',
    price: 419,
    tag: 'Plant-Based',
    isVeg: true,
    accentColor: '#0ca678',
    ingredients: {
      baseName: 'Gluten-Free Cauliflower',
      sauceName: 'San Marzano Marinara',
      cheeseName: 'Plant-Based Mozzarella',
      vegetableNames: ['Baby Spinach', 'Bell Peppers', 'Sweet Corn'],
    },
  },
];

export async function seedDatabase() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@pizzacraft.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPass123!';
  const adminName = process.env.ADMIN_NAME || 'Kitchen Admin';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isVerified: true,
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  }

  for (const item of INVENTORY_SEED) {
    await InventoryItem.updateOne(
      { name: item.name, category: item.category },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  for (const pizza of PIZZA_VARIETIES_SEED) {
    await PizzaVariety.updateOne(
      { name: pizza.name },
      { $setOnInsert: pizza },
      { upsert: true }
    );
  }

  console.log('Inventory & pizza varieties seed check complete.');
}
