const STAGES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];

export default function OrderStatusTracker({ status }) {
  const currentIdx = STAGES.indexOf(status);

  return (
    <div className="status-stepper" aria-label={`Order status: ${status}`}>
      {STAGES.map((stage, idx) => (
        <div
          key={stage}
          className={`status-step ${idx <= currentIdx ? 'reached' : ''}`}
        >
          {idx <= currentIdx ? '✓ ' : ''}
          {stage}
        </div>
      ))}
    </div>
  );
}
