# WebDev-L2-LoginAuth — Client-Side Authentication System

**Track:** Web Development & Designing (Level 2 · Task 4)  
**Tech Stack:** HTML5, CSS3, Vanilla JavaScript (`localStorage` + Salted SHA-256)

## Pages & Flow
- `register.html` — User registration with non-empty checks, password policy validation (minimum 8 characters, at least 1 number), confirmation check, and duplicate account detection
- `index.html` — Login page verifying credentials without revealing which field is incorrect
- `dashboard.html` — Protected dashboard page that checks active session immediately on load and redirects unauthenticated visitors back to `index.html`; includes a Logout button that clears the session

## Security Details
- Passwords are never stored in plain text. Each account generates a random 16-byte salt and stores only the **SHA-256** digest (`crypto.subtle.digest` with a pure-JS SHA-256 fallback for `file://` contexts).

## How to Run
Open `index.html` (or `register.html`) directly in any web browser, or serve the folder via a local static server.
