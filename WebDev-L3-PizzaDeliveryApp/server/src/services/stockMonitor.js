import cron from 'node-cron';
import { InventoryItem } from '../models/InventoryItem.js';
import { sendEmail } from './emailService.js';

const ALERT_COOLDOWN_MS = 15 * 60 * 1000; // Avoid duplicate alerts within 15 minutes unless forced

export async function checkLowStockAndNotify(io = null, force = false) {
  const allItems = await InventoryItem.find({});
  const lowItems = allItems.filter((item) => item.stock < item.threshold);

  if (lowItems.length === 0) {
    return { lowItems: [], emailSent: false };
  }

  const now = Date.now();
  const itemsToAlert = force
    ? lowItems
    : lowItems.filter(
        (item) => !item.lastAlertSentAt || now - item.lastAlertSentAt.getTime() > ALERT_COOLDOWN_MS
      );

  if (io) {
    io.to('admins').emit('inventory:lowStock', {
      count: lowItems.length,
      items: lowItems.map((i) => ({
        _id: i._id,
        name: i.name,
        category: i.category,
        stock: i.stock,
        threshold: i.threshold,
      })),
    });
  }

  if (itemsToAlert.length === 0) {
    return { lowItems, emailSent: false };
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@pizzacraft.local';
  const rowsHtml = itemsToAlert
    .map(
      (i) =>
        `<li><strong>${i.name}</strong> (${i.category}): <strong>${i.stock}</strong> units left (threshold: ${i.threshold})</li>`
    )
    .join('');

  const rowsText = itemsToAlert
    .map((i) => `- ${i.name} (${i.category}): ${i.stock} units left (threshold: ${i.threshold})`)
    .join('\n');

  await sendEmail({
    to: adminEmail,
    subject: `[PizzaCraft Alert] ${itemsToAlert.length} inventory item(s) below threshold`,
    text: `Low stock alert from PizzaCraft scheduled monitor:\n\n${rowsText}\n\nPlease restock from the Admin Inventory Dashboard.`,
    html: `<h2>Low Stock Inventory Alert</h2><p>The following items have fallen below their configured threshold:</p><ul>${rowsHtml}</ul><p>Please restock via the Admin Inventory Dashboard.</p>`,
  });

  const alertTime = new Date();
  await InventoryItem.updateMany(
    { _id: { $in: itemsToAlert.map((i) => i._id) } },
    { $set: { lastAlertSentAt: alertTime } }
  );

  return { lowItems, emailSent: true, alertedCount: itemsToAlert.length };
}

export function startStockMonitorCron(io) {
  const scheduleExpr = process.env.LOW_STOCK_CRON || '*/5 * * * *';
  const task = cron.schedule(scheduleExpr, async () => {
    try {
      await checkLowStockAndNotify(io, false);
    } catch (err) {
      console.error('Low-stock cron check failed:', err.message);
    }
  });
  console.log(`Stock monitor cron started (${scheduleExpr})`);
  return task;
}
