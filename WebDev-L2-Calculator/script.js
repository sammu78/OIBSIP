const OPERATORS = new Set(['+', '-', '*', '/']);

function tokenize(expression) {
  const tokens = [];
  let index = 0;
  const clean = expression.replace(/\s+/g, '');

  while (index < clean.length) {
    const ch = clean[index];

    if (OPERATORS.has(ch)) {
      const isUnaryMinus =
        ch === '-' &&
        (tokens.length === 0 || OPERATORS.has(tokens[tokens.length - 1]));

      if (isUnaryMinus) {
        let numStr = '-';
        index += 1;
        while (index < clean.length && /[\d.]/.test(clean[index])) {
          numStr += clean[index];
          index += 1;
        }
        if (numStr === '-' || numStr === '-.') {
          return { error: 'Invalid expression' };
        }
        const parsed = parseFloat(numStr);
        if (Number.isNaN(parsed)) {
          return { error: 'Invalid number' };
        }
        tokens.push(parsed);
        continue;
      }

      tokens.push(ch);
      index += 1;
    } else if (/[\d.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (index < clean.length && /[\d.]/.test(clean[index])) {
        if (clean[index] === '.') {
          dotCount += 1;
          if (dotCount > 1) {
            return { error: 'Invalid decimal number' };
          }
        }
        numStr += clean[index];
        index += 1;
      }
      const parsed = parseFloat(numStr);
      if (Number.isNaN(parsed)) {
        return { error: 'Invalid number' };
      }
      tokens.push(parsed);
    } else {
      return { error: 'Unsupported character' };
    }
  }

  return { tokens };
}

function evaluateExpression(expression) {
  if (!expression || typeof expression !== 'string') {
    return { error: 'Empty expression' };
  }

  const { tokens, error } = tokenize(expression);
  if (error) {
    return { error };
  }

  if (tokens.length === 0) {
    return { error: 'Empty expression' };
  }

  if (typeof tokens[tokens.length - 1] !== 'number') {
    return { error: 'Incomplete expression' };
  }

  // First pass: handle multiplication and division
  const reduced = [tokens[0]];
  for (let i = 1; i < tokens.length; i += 2) {
    const operator = tokens[i];
    const nextValue = tokens[i + 1];

    if (typeof operator !== 'string' || typeof nextValue !== 'number') {
      return { error: 'Invalid syntax' };
    }

    if (operator === '*' || operator === '/') {
      const leftValue = reduced.pop();
      if (operator === '/' && nextValue === 0) {
        return { error: 'Cannot divide by zero' };
      }
      const computed = operator === '*' ? leftValue * nextValue : leftValue / nextValue;
      reduced.push(computed);
    } else {
      reduced.push(operator, nextValue);
    }
  }

  // Second pass: handle addition and subtraction
  let total = reduced[0];
  for (let i = 1; i < reduced.length; i += 2) {
    const operator = reduced[i];
    const operand = reduced[i + 1];

    switch (operator) {
      case '+':
        total += operand;
        break;
      case '-':
        total -= operand;
        break;
      default:
        return { error: 'Unknown operator' };
    }
  }

  if (!Number.isFinite(total)) {
    return { error: 'Result out of range' };
  }

  const normalized = Math.round(total * 1e10) / 1e10;
  return { value: Object.is(normalized, -0) ? 0 : normalized };
}

function formatDisplayExpression(expr) {
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−');
}

if (typeof document !== 'undefined') {
  const expressionDisplay = document.getElementById('expressionDisplay');
  const mainDisplay = document.getElementById('mainDisplay');
  const buttons = document.querySelectorAll('#keypad .key');

  let currentInput = '0';
  let lastExpression = '';
  let justEvaluated = false;
  let hasError = false;

  function render() {
    expressionDisplay.textContent = formatDisplayExpression(lastExpression);
    mainDisplay.textContent = hasError ? currentInput : formatDisplayExpression(currentInput);
    mainDisplay.classList.toggle('error', hasError);
  }

  function getCurrentNumberSegment(expr) {
    const parts = expr.split(/[+\-*/]/);
    return parts[parts.length - 1];
  }

  function appendDigitOrDot(val) {
    if (hasError) {
      currentInput = '0';
      lastExpression = '';
      hasError = false;
    }

    if (justEvaluated) {
      currentInput = val === '.' ? '0.' : val;
      lastExpression = '';
      justEvaluated = false;
      render();
      return;
    }

    const segment = getCurrentNumberSegment(currentInput);

    if (val === '.') {
      if (segment.includes('.')) {
        return;
      }
      if (segment === '') {
        currentInput += '0.';
      } else {
        currentInput += '.';
      }
    } else if (currentInput === '0') {
      currentInput = val;
    } else if (segment === '0' && val === '0') {
      return;
    } else if (segment === '0' && val !== '0') {
      currentInput = currentInput.slice(0, -1) + val;
    } else {
      currentInput += val;
    }

    render();
  }

  function appendOperator(op) {
    if (hasError) {
      return;
    }

    if (justEvaluated) {
      justEvaluated = false;
    }

    const lastChar = currentInput[currentInput.length - 1];
    if (OPERATORS.has(lastChar)) {
      currentInput = currentInput.slice(0, -1) + op;
    } else if (lastChar === '.') {
      currentInput += '0' + op;
    } else {
      currentInput += op;
    }

    render();
  }

  function clearAll() {
    currentInput = '0';
    lastExpression = '';
    justEvaluated = false;
    hasError = false;
    render();
  }

  function backspace() {
    if (hasError) {
      clearAll();
      return;
    }

    if (justEvaluated) {
      lastExpression = '';
      justEvaluated = false;
    }

    if (currentInput.length <= 1) {
      currentInput = '0';
    } else {
      currentInput = currentInput.slice(0, -1);
      if (currentInput === '-') {
        currentInput = '0';
      }
    }

    render();
  }

  function calculate() {
    if (hasError) {
      return;
    }

    let exprToEvaluate = currentInput;
    const lastChar = exprToEvaluate[exprToEvaluate.length - 1];
    if (OPERATORS.has(lastChar)) {
      exprToEvaluate = exprToEvaluate.slice(0, -1);
    }

    const result = evaluateExpression(exprToEvaluate);
    lastExpression = `${exprToEvaluate} =`;

    if (result.error) {
      currentInput = result.error;
      hasError = true;
      justEvaluated = false;
    } else {
      currentInput = String(result.value);
      hasError = false;
      justEvaluated = true;
    }

    render();
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      const value = button.dataset.value;

      if (action === 'clear') {
        clearAll();
      } else if (action === 'backspace') {
        backspace();
      } else if (action === 'equals') {
        calculate();
      } else if (value && OPERATORS.has(value)) {
        appendOperator(value);
      } else if (value) {
        appendDigitOrDot(value);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (/^[0-9.]$/.test(event.key)) {
      appendDigitOrDot(event.key);
    } else if (OPERATORS.has(event.key)) {
      event.preventDefault();
      appendOperator(event.key);
    } else if (event.key === 'Enter' || event.key === '=') {
      event.preventDefault();
      calculate();
    } else if (event.key === 'Backspace') {
      backspace();
    } else if (event.key === 'Escape' || event.key.toLowerCase() === 'c') {
      clearAll();
    }
  });

  render();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { evaluateExpression, tokenize };
}
