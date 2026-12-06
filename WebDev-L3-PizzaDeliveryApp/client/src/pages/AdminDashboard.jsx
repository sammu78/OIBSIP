import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ORDER_STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export default function AdminDashboard() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [emailAlerts, setEmailAlerts] = useState([]);
  const [draftStock, setDraftStock] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [ordersData, invData] = await Promise.all([
        api.getAllOrders(),
        api.getInventory(),
      ]);
      setOrders(ordersData.orders || []);
      setInventory(invData.items || []);
      setEmailAlerts(invData.emailAlerts || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
    if (!token) return undefined;

    const socket = io({ auth: { token } });

    socket.on('order:created', (newOrder) => {
      setOrders((prev) => (prev.some((o) => o._id === newOrder._id) ? prev : [newOrder, ...prev]));
      loadAdminData();
    });

    socket.on('order:statusUpdated', (updatedOrder) => {
      setOrders((prev) => prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)));
    });

    socket.on('inventory:lowStock', () => {
      loadAdminData();
    });

    return () => socket.disconnect();
  }, [token, loadAdminData]);

  async function handleStatusChange(orderId, status) {
    setError('');
    setMessage('');
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      setMessage(`Order #${res.order.orderCode} updated to "${status}".`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStockUpdate(item) {
    setError('');
    setMessage('');
    const nextVal = draftStock[item._id] !== undefined ? Number(draftStock[item._id]) : item.stock;
    try {
      const res = await api.updateInventoryItem(item._id, { stock: nextVal });
      setInventory((prev) => prev.map((i) => (i._id === item._id ? res.item : i)));
      setMessage(`Updated stock for "${item.name}" to ${res.item.stock} units.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTriggerAlertCheck() {
    setError('');
    setMessage('');
    try {
      const res = await api.triggerAlertCheck();
      setEmailAlerts(res.emailAlerts || []);
      setMessage(
        res.lowStockCount > 0
          ? `Found ${res.lowStockCount} low-stock item(s). Notification email queued.`
          : 'All inventory items are currently above their alert thresholds.'
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const lowStockItems = inventory.filter((i) => i.stock < i.threshold);

  return (
    <div className="container page-section">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <span className="badge warning">Admin Operations Console</span>
          <h1 style={{ marginTop: '0.4rem', marginBottom: '0.2rem' }}>Kitchen Orders &amp; Inventory</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Update order stages in real time and manage base, sauce, cheese, and vegetable stock.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={handleTriggerAlertCheck}>
          Run Low-Stock Alert Check
        </button>
      </div>

      {message && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{message}</div>}
      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {lowStockItems.length > 0 && (
        <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
          <strong>Low Stock Warning:</strong>{' '}
          {lowStockItems.map((i) => `${i.name} (${i.stock}/${i.threshold})`).join(', ')}
        </div>
      )}

      {/* Order Management Panel */}
      <section className="card" style={{ marginBottom: '2rem' }}>
        <h2>Incoming Orders ({orders.length})</h2>
        {orders.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>No orders placed yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order Code</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update Stage</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <strong>{order.orderCode}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {new Date(order.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div>{order.customerName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {order.deliveryAddress}
                      </div>
                    </td>
                    <td>
                      {order.items.map((item, idx) => (
                        <div key={idx}>
                          {item.quantity}&times; {item.name}
                        </div>
                      ))}
                    </td>
                    <td><strong>₹{order.totalAmount}</strong></td>
                    <td>
                      <span className="badge success">{order.status}</span>
                    </td>
                    <td>
                      <select
                        aria-label={`Update status for ${order.orderCode}`}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        style={{ padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid var(--border)' }}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Inventory Dashboard */}
      <section className="card" style={{ marginBottom: '2rem' }}>
        <h2>Inventory Stock Management</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Threshold</th>
                <th>Status</th>
                <th>Manual Stock Update</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => {
                const isLow = item.stock < item.threshold;
                return (
                  <tr key={item._id}>
                    <td><strong>{item.name}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{item.category}</td>
                    <td><strong>{item.stock}</strong></td>
                    <td>{item.threshold}</td>
                    <td>
                      <span className={`badge ${isLow ? 'warning' : 'success'}`}>
                        {isLow ? 'Low Stock' : 'Healthy'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          aria-label={`Stock for ${item.name}`}
                          value={draftStock[item._id] !== undefined ? draftStock[item._id] : item.stock}
                          onChange={(e) =>
                            setDraftStock((prev) => ({ ...prev, [item._id]: e.target.value }))
                          }
                          style={{ width: '82px', padding: '0.4rem 0.55rem', borderRadius: '8px', border: '1px solid var(--border)' }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.42rem 0.8rem' }}
                          onClick={() => handleStockUpdate(item)}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Automated Email Alert Log */}
      <section className="card">
        <h2>Automated Low-Stock Email Alerts (node-cron + nodemailer)</h2>
        {emailAlerts.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
            No automated alert emails triggered yet during this server session.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {emailAlerts.slice(0, 8).map((log) => (
              <div key={log.id} className="alert alert-info">
                <strong>{log.subject}</strong> &rarr; {log.to} ({log.mode}) &middot;{' '}
                {new Date(log.sentAt).toLocaleString()}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
