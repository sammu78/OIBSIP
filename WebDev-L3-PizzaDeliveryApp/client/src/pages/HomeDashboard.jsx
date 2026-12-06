import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import OrderStatusTracker from '../components/OrderStatusTracker';

export default function HomeDashboard() {
  const { user, token, addToCart } = useAuth();
  const [varieties, setVarieties] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [feedback, setFeedback] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user || user.role !== 'user') return;
    try {
      const data = await api.getMyOrders();
      setOrders(data.orders || []);
    } catch {
      // Keep UI resilient if background poll fails momentarily
    }
  }, [user]);

  useEffect(() => {
    async function loadCatalog() {
      try {
        const data = await api.getPizzasAndOptions();
        setVarieties(data.varieties || []);
      } finally {
        setLoadingMenu(false);
      }
    }
    loadCatalog();
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'user' || !token) return undefined;

    loadOrders();

    const socket = io({
      auth: { token },
    });

    socket.on('order:created', (newOrder) => {
      setOrders((prev) => {
        if (prev.some((o) => o._id === newOrder._id)) return prev;
        return [newOrder, ...prev];
      });
    });

    socket.on('order:statusUpdated', (updatedOrder) => {
      setOrders((prev) =>
        prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o))
      );
    });

    const pollInterval = setInterval(loadOrders, 6000);

    return () => {
      clearInterval(pollInterval);
      socket.disconnect();
    };
  }, [user, token, loadOrders]);

  function handleAddVariety(pizza) {
    addToCart({
      type: 'preset',
      presetPizzaId: pizza._id,
      name: pizza.name,
      unitPrice: pizza.price,
      quantity: 1,
      summary: `${pizza.ingredients?.baseName}, ${pizza.ingredients?.sauceName}, ${pizza.ingredients?.cheeseName}`,
    });
    setFeedback(`Added "${pizza.name}" to your order cart.`);
    setTimeout(() => setFeedback(''), 2500);
  }

  return (
    <div className="container page-section">
      <section className="hero-banner">
        <div>
          <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffd8c2' }}>
            Wood-Fired Artisan Kitchen &middot; Live Tracking
          </span>
          <h1>Handcrafted Pizzas, Built Your Way.</h1>
          <p>
            Choose from our signature chef varieties or craft a custom pizza step-by-step across
            5 artisan bases, 5 sauces, 4 cheeses, and fresh garden vegetables.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link to="/builder" className="btn btn-primary">
              Build Custom Pizza
            </Link>
            <Link to="/summary" className="btn btn-outline" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
              View Order Summary
            </Link>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="alert alert-success" style={{ marginBottom: '1.25rem' }}>
          {feedback}
        </div>
      )}

      {user?.role === 'user' && (
        <section style={{ marginBottom: '2.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0 }}>Your Live Orders</h2>
            <span className="badge success">Real-Time Updates Enabled</span>
          </div>

          {orders.length === 0 ? (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                You haven&rsquo;t placed an order yet. Pick a signature pizza below or customize your own!
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {orders.map((order) => (
                <article key={order._id} className="card">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem' }}>
                    <div>
                      <strong>Order #{order.orderCode}</strong>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        Placed {new Date(order.createdAt).toLocaleString()} &middot; Total ₹{order.totalAmount}
                      </div>
                    </div>
                    <span className="badge success">{order.status}</span>
                  </div>

                  <div style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>
                    {order.items.map((item, idx) => (
                      <div key={idx}>
                        {item.quantity}&times; <strong>{item.name}</strong> (₹{item.unitPrice * item.quantity})
                      </div>
                    ))}
                  </div>

                  <OrderStatusTracker status={order.status} />
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.25rem' }}>Available Pizza Varieties</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              Prepared fresh to order; every order automatically updates kitchen inventory.
            </p>
          </div>
        </div>

        {loadingMenu ? (
          <div className="card">Loading pizza menu...</div>
        ) : (
          <div className="pizza-grid">
            {varieties.map((pizza) => (
              <article key={pizza._id} className="card pizza-card">
                <div>
                  <div className="pizza-art" style={{ background: pizza.accentColor || '#c93b1b' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', background: 'rgba(0,0,0,0.25)', padding: '0.25rem 0.65rem', borderRadius: '999px' }}>
                      {pizza.tag}
                    </span>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700 }}>
                      ₹{pizza.price}
                    </span>
                  </div>
                  <h3 style={{ marginTop: '1rem', marginBottom: '0.45rem' }}>{pizza.name}</h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                    {pizza.description}
                  </p>
                </div>

                <div className="pizza-meta">
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {pizza.ingredients?.baseName}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleAddVariety(pizza)}
                  >
                    + Add to Order
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
