import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import RazorpayTestModal from '../components/RazorpayTestModal';

export default function OrderSummary() {
  const { user, cart, updateCartQuantity, removeFromCart, clearCart } = useAuth();
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [rzpOrder, setRzpOrder] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const totalAmount = subtotal + tax;

  async function handleCheckout(e) {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate('/login');
      return;
    }

    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    if (!deliveryAddress.trim() || !phone.trim()) {
      setError('Please enter your delivery address and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const payloadItems = cart.map((item) =>
        item.type === 'preset'
          ? { type: 'preset', presetPizzaId: item.presetPizzaId, quantity: item.quantity }
          : { type: 'custom', customSelection: item.customSelection, quantity: item.quantity }
      );
      const orderResp = await api.createRazorpayOrder(payloadItems);
      setRzpOrder(orderResp);
      setModalOpen(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentSuccess(paymentResult) {
    setSubmitting(true);
    setError('');
    try {
      const payloadItems = cart.map((item) =>
        item.type === 'preset'
          ? { type: 'preset', presetPizzaId: item.presetPizzaId, quantity: item.quantity }
          : { type: 'custom', customSelection: item.customSelection, quantity: item.quantity }
      );

      await api.verifyPayment({
        items: payloadItems,
        deliveryAddress,
        phone,
        notes,
        ...paymentResult,
      });

      clearCart();
      setModalOpen(false);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  function handlePaymentFailure() {
    setModalOpen(false);
    setError('Razorpay Test Payment failed or was declined. No order was placed.');
  }

  return (
    <div className="container page-section">
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge">Pre-Payment Review</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.3rem' }}>Order Summary</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          Review your selected pizzas and delivery details before Razorpay test-mode checkout.
        </p>
      </div>

      {cart.length === 0 ? (
        <div className="card">
          <p style={{ marginTop: 0 }}>Your order cart is currently empty.</p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/" className="btn btn-outline">
              Browse Pizza Menu
            </Link>
            <Link to="/builder" className="btn btn-primary">
              Build Custom Pizza
            </Link>
          </div>
        </div>
      ) : (
        <div className="builder-layout">
          <section className="card">
            <h2>Items in Your Order</h2>
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {cart.map((item) => (
                <div
                  key={item.cartId}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '1rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <strong>{item.name}</strong>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{item.summary}</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, marginTop: '0.25rem' }}>
                      ₹{item.unitPrice} each
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => updateCartQuantity(item.cartId, -1)}
                    >
                      −
                    </button>
                    <strong>{item.quantity}</strong>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => updateCartQuantity(item.cartId, 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => removeFromCart(item.cartId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="card">
            <h2>Delivery &amp; Payment</h2>

            {!user && (
              <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
                Please <Link to="/login" style={{ fontWeight: 700, textDecoration: 'underline' }}>sign in</Link> to complete checkout.
              </div>
            )}

            <form onSubmit={handleCheckout} className="form-stack">
              <div className="field">
                <label htmlFor="deliveryAddress">Delivery Address</label>
                <textarea
                  id="deliveryAddress"
                  rows="3"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House/Flat No, Street, Landmark, City"
                />
              </div>

              <div className="field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="field">
                <label htmlFor="notes">Kitchen Instructions (Optional)</label>
                <input
                  id="notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra oregano, ring doorbell once"
                />
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem', display: 'grid', gap: '0.35rem', fontSize: '0.94rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>GST (5%)</span>
                  <span>₹{tax}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', marginTop: '0.25rem' }}>
                  <strong>Total Payable</strong>
                  <strong>₹{totalAmount}</strong>
                </div>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Preparing Checkout...' : `Pay ₹${totalAmount} via Razorpay (Test Mode)`}
              </button>
            </form>
          </aside>
        </div>
      )}

      <RazorpayTestModal
        open={modalOpen}
        orderData={rzpOrder}
        customer={user}
        submitting={submitting}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
