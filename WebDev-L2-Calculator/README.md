# WebDev-L2-Calculator — Expression Calculator

**Track:** Web Development & Designing (Level 2 · Task 1)  
**Tech Stack:** HTML5, CSS3 (CSS Grid), Vanilla JavaScript (no `eval()`)

## Features Implemented
- Dual-line display showing the current expression and evaluated result
- Full CSS Grid keypad with digits (`0–9`), decimal point (`.`), arithmetic operators (`+`, `−`, `×`, `÷`), Equals (`=`), Clear (`C`), and Backspace (`DEL`)
- Custom tokenizer and two-pass precedence-aware evaluator (multiplication/division before addition/subtraction) without using `eval()`
- Sequential operator chaining and division-by-zero error protection
- Event listeners attached cleanly via JavaScript (zero inline `onclick` attributes) plus full keyboard support

## How to Run
Open `index.html` directly in any web browser.
