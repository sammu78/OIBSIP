const UNIT_META = {
  C: { label: 'Celsius', symbol: '°C', min: -273.15 },
  F: { label: 'Fahrenheit', symbol: '°F', min: -459.67 },
  K: { label: 'Kelvin', symbol: 'K', min: 0 },
};

function convertTemperature(rawInput, fromUnit, toUnit) {
  const trimmed = String(rawInput).trim();
  if (!trimmed) {
    return { error: 'Please enter a temperature value.' };
  }

  const numericPattern = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;
  if (!numericPattern.test(trimmed)) {
    return { error: 'Invalid input. Please enter a valid number (e.g., 25 or -12.5).' };
  }

  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return { error: 'Temperature value is out of representable numeric range.' };
  }

  const minAllowed = UNIT_META[fromUnit].min;
  if (value < minAllowed) {
    return {
      error: `Below absolute zero! ${UNIT_META[fromUnit].label} cannot be less than ${minAllowed} ${UNIT_META[fromUnit].symbol}.`,
    };
  }

  let celsius;
  if (fromUnit === 'C') {
    celsius = value;
  } else if (fromUnit === 'F') {
    celsius = ((value - 32) * 5) / 9;
  } else {
    celsius = value - 273.15;
  }

  // Clamp tiny floating-point drift near absolute zero
  if (celsius < -273.15 && celsius > -273.150001) {
    celsius = -273.15;
  }

  const fahrenheit = (celsius * 9) / 5 + 32;
  const kelvin = celsius + 273.15;

  const map = { C: celsius, F: fahrenheit, K: kelvin };
  return {
    error: null,
    inputValue: value,
    fromUnit,
    toUnit,
    targetValue: map[toUnit],
    all: map,
  };
}

function formatNumber(num) {
  const rounded = Math.round(num * 10000) / 10000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('converterForm');
  const tempInput = document.getElementById('tempInput');
  const fromUnitSelect = document.getElementById('fromUnit');
  const toUnitSelect = document.getElementById('toUnit');
  const swapBtn = document.getElementById('swapBtn');
  const resetBtn = document.getElementById('resetBtn');
  const errorMessage = document.getElementById('errorMessage');
  const primaryValue = document.getElementById('primaryValue');
  const resultContext = document.getElementById('resultContext');
  const outCelsius = document.getElementById('outCelsius');
  const outFahrenheit = document.getElementById('outFahrenheit');
  const outKelvin = document.getElementById('outKelvin');

  function clearOutputs() {
    primaryValue.textContent = '—';
    resultContext.textContent = 'Enter a valid temperature and click Convert.';
    outCelsius.textContent = '— °C';
    outFahrenheit.textContent = '— °F';
    outKelvin.textContent = '— K';
  }

  function runConversion() {
    const result = convertTemperature(
      tempInput.value,
      fromUnitSelect.value,
      toUnitSelect.value
    );

    if (result.error) {
      errorMessage.textContent = result.error;
      tempInput.classList.add('invalid');
      clearOutputs();
      return;
    }

    errorMessage.textContent = '';
    tempInput.classList.remove('invalid');

    const targetSymbol = UNIT_META[result.toUnit].symbol;
    const fromSymbol = UNIT_META[result.fromUnit].symbol;

    primaryValue.textContent = `${formatNumber(result.targetValue)} ${targetSymbol}`;
    resultContext.textContent = `${formatNumber(result.inputValue)} ${fromSymbol} equals ${formatNumber(result.targetValue)} ${targetSymbol}`;

    outCelsius.textContent = `${formatNumber(result.all.C)} °C`;
    outFahrenheit.textContent = `${formatNumber(result.all.F)} °F`;
    outKelvin.textContent = `${formatNumber(result.all.K)} K`;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runConversion();
  });

  swapBtn.addEventListener('click', () => {
    const prevFrom = fromUnitSelect.value;
    fromUnitSelect.value = toUnitSelect.value;
    toUnitSelect.value = prevFrom;
    if (tempInput.value.trim() !== '') {
      runConversion();
    }
  });

  resetBtn.addEventListener('click', () => {
    tempInput.value = '';
    errorMessage.textContent = '';
    tempInput.classList.remove('invalid');
    clearOutputs();
    tempInput.focus();
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      tempInput.value = btn.dataset.val;
      fromUnitSelect.value = btn.dataset.unit;
      toUnitSelect.value = btn.dataset.unit === 'C' ? 'F' : 'C';
      runConversion();
    });
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { convertTemperature, formatNumber };
}
