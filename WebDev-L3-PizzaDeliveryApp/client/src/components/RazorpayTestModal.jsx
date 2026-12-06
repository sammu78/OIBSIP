export default function RazorpayTestModal({
  open,
  orderData,
  customer,
  onSuccess,
  onFailure,
  onClose,
  submitting,
}) {
  if (!open || !orderData) return null;

  const amountRupees = (orderData.amount / 100).toFixed(2);

  function handleSimulateSuccess() {
    const fakePaymentId = `pay_test_${Date.now().toString(36)}`;
    onSuccess({
      razorpayOrderId: orderData.razorpayOrderId,
      razorpayPaymentId: fakePaymentId,
      razorpaySignature: 'test_mode_verified',
      mode: orderData.mode,
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rzpTitle">
      <div className="rzp-modal">
        <div className="rzp-header">
          <div style={{ fontSize: '0.78rem', opacity: 0.85, textTransform: 'uppercase' }}>
            Razorpay Test Mode Checkout
          </div>
          <h2 id="rzpTitle" style={{ margin: '0.2rem 0 0', fontSize: '1.35rem', color: '#fff' }}>
            PizzaCraft Kitchen
          </h2>
          <div style={{ marginTop: '0.35rem', fontSize: '1.15rem', fontWeight: 700 }}>
            ₹{amountRupees} INR
          </div>
        </div>

        <div className="rzp-body">
          <p style={{ marginTop: 0, fontSize: '0.92rem', color: '#475569' }}>
            Order ID: <code>{orderData.razorpayOrderId}</code>
            <br />
            Customer: <strong>{customer?.email}</strong>
          </p>

          <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
            Test Mode Active: Click <strong>Success</strong> below to simulate a confirmed Razorpay
            payment and place your order.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-emerald"
              disabled={submitting}
              onClick={handleSimulateSuccess}
            >
              {submitting ? 'Confirming Order...' : 'Success (Confirm Payment)'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={onFailure}
            >
              Simulate Failure
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
