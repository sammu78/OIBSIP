import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STEPS = [
  { number: 1, title: 'Step 1: Pizza Base' },
  { number: 2, title: 'Step 2: Sauce' },
  { number: 3, title: 'Step 3: Cheese' },
  { number: 4, title: 'Step 4: Vegetables' },
];

export default function PizzaBuilder() {
  const [options, setOptions] = useState({ bases: [], sauces: [], cheeses: [], vegetables: [] });
  const [step, setStep] = useState(1);
  const [selectedBase, setSelectedBase] = useState(null);
  const [selectedSauce, setSelectedSauce] = useState(null);
  const [selectedCheese, setSelectedCheese] = useState(null);
  const [selectedVeggies, setSelectedVeggies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToCart } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadOptions() {
      try {
        const data = await api.getPizzasAndOptions();
        setOptions(data.builderOptions);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadOptions();
  }, []);

  function toggleVeggie(veg) {
    setSelectedVeggies((prev) => {
      const exists = prev.some((item) => item._id === veg._id);
      if (exists) {
        return prev.filter((item) => item._id !== veg._id);
      }
      return [...prev, veg];
    });
  }

  const totalPrice =
    (selectedBase?.price || 0) +
    (selectedSauce?.price || 0) +
    (selectedCheese?.price || 0) +
    selectedVeggies.reduce((sum, v) => sum + v.price, 0);

  const canProceedCurrentStep =
    (step === 1 && Boolean(selectedBase)) ||
    (step === 2 && Boolean(selectedSauce)) ||
    (step === 3 && Boolean(selectedCheese)) ||
    step === 4;

  const isComplete = Boolean(selectedBase && selectedSauce && selectedCheese);

  function handleAddCustomPizza() {
    if (!isComplete) {
      setError('Please complete Steps 1, 2, and 3 (Base, Sauce, and Cheese).');
      return;
    }

    addToCart({
      type: 'custom',
      name: `Custom ${selectedBase.name} Pizza`,
      unitPrice: totalPrice,
      quantity: 1,
      summary: [
        selectedBase.name,
        selectedSauce.name,
        selectedCheese.name,
        selectedVeggies.length > 0
          ? selectedVeggies.map((v) => v.name).join(', ')
          : 'No extra vegetables',
      ].join(' · '),
      customSelection: {
        baseId: selectedBase._id,
        sauceId: selectedSauce._id,
        cheeseId: selectedCheese._id,
        vegetableIds: selectedVeggies.map((v) => v._id),
      },
    });

    navigate('/summary');
  }

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card">Loading custom pizza ingredients...</div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="badge">4-Step Custom Pizza Builder</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '0.35rem' }}>Craft Your Own Pizza</h1>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          Select your base, sauce, cheese, and multiple fresh vegetables.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div className="builder-layout">
        <section className="card">
          <div className="steps-bar">
            {STEPS.map((s) => {
              const isDone =
                (s.number === 1 && selectedBase) ||
                (s.number === 2 && selectedSauce) ||
                (s.number === 3 && selectedCheese) ||
                (s.number === 4 && selectedVeggies.length > 0);
              return (
                <button
                  key={s.number}
                  type="button"
                  className={`step-pill ${step === s.number ? 'active' : isDone ? 'done' : ''}`}
                  onClick={() => setStep(s.number)}
                >
                  {s.title}
                </button>
              );
            })}
          </div>

          {step === 1 && (
            <div>
              <h2>Step 1: Choose a Pizza Base (5 Options)</h2>
              <div className="options-grid">
                {options.bases.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    disabled={item.stock < 1}
                    className={`option-card ${selectedBase?._id === item._id ? 'selected' : ''}`}
                    onClick={() => setSelectedBase(item)}
                  >
                    <div className="option-head">
                      <span>{item.name}</span>
                      <span>₹{item.price}</span>
                    </div>
                    <p className="option-desc">{item.description}</p>
                    <span className="badge success">{item.stock} in stock</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2>Step 2: Choose a Sauce (5 Options)</h2>
              <div className="options-grid">
                {options.sauces.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    disabled={item.stock < 1}
                    className={`option-card ${selectedSauce?._id === item._id ? 'selected' : ''}`}
                    onClick={() => setSelectedSauce(item)}
                  >
                    <div className="option-head">
                      <span>{item.name}</span>
                      <span>₹{item.price}</span>
                    </div>
                    <p className="option-desc">{item.description}</p>
                    <span className="badge success">{item.stock} in stock</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2>Step 3: Choose a Cheese Type</h2>
              <div className="options-grid">
                {options.cheeses.map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    disabled={item.stock < 1}
                    className={`option-card ${selectedCheese?._id === item._id ? 'selected' : ''}`}
                    onClick={() => setSelectedCheese(item)}
                  >
                    <div className="option-head">
                      <span>{item.name}</span>
                      <span>₹{item.price}</span>
                    </div>
                    <p className="option-desc">{item.description}</p>
                    <span className="badge success">{item.stock} in stock</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2>Step 4: Choose Vegetables (Multi-Select)</h2>
              <div className="options-grid">
                {options.vegetables.map((item) => {
                  const active = selectedVeggies.some((v) => v._id === item._id);
                  return (
                    <button
                      key={item._id}
                      type="button"
                      disabled={item.stock < 1}
                      className={`option-card ${active ? 'selected' : ''}`}
                      onClick={() => toggleVeggie(item)}
                    >
                      <div className="option-head">
                        <span>
                          {active ? '✓ ' : ''}
                          {item.name}
                        </span>
                        <span>₹{item.price}</span>
                      </div>
                      <p className="option-desc">{item.description}</p>
                      <span className="badge success">{item.stock} in stock</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              &larr; Previous Step
            </button>

            {step < 4 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canProceedCurrentStep}
                onClick={() => setStep((s) => Math.min(4, s + 1))}
              >
                Next Step &rarr;
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-emerald"
                disabled={!isComplete}
                onClick={handleAddCustomPizza}
              >
                Add Custom Pizza &amp; Review Order
              </button>
            )}
          </div>
        </section>

        <aside className="card">
          <h3>Your Custom Pizza</h3>
          <div style={{ display: 'grid', gap: '0.65rem', fontSize: '0.92rem' }}>
            <div>
              <strong>Base:</strong> {selectedBase ? `${selectedBase.name} (₹${selectedBase.price})` : 'Not selected'}
            </div>
            <div>
              <strong>Sauce:</strong> {selectedSauce ? `${selectedSauce.name} (₹${selectedSauce.price})` : 'Not selected'}
            </div>
            <div>
              <strong>Cheese:</strong> {selectedCheese ? `${selectedCheese.name} (₹${selectedCheese.price})` : 'Not selected'}
            </div>
            <div>
              <strong>Vegetables ({selectedVeggies.length}):</strong>{' '}
              {selectedVeggies.length > 0
                ? selectedVeggies.map((v) => `${v.name} (₹${v.price})`).join(', ')
                : 'Optional'}
            </div>
          </div>

          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem' }}>
            <strong>Pizza Total</strong>
            <strong>₹{totalPrice}</strong>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={!isComplete}
            onClick={handleAddCustomPizza}
          >
            Proceed to Order Summary
          </button>
        </aside>
      </div>
    </div>
  );
}
