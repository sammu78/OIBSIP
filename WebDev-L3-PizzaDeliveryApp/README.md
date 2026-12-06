# WebDev-L3-PizzaDeliveryApp — PizzaCraft Full-Stack Application

**Track:** Web Development & Designing (Level 3 · Task 1)  
**Tech Stack:** React.js (Vite + React Router + Socket.IO Client), Node.js + Express.js, MongoDB (Mongoose), Razorpay (Test Mode), `nodemailer`, `node-cron`

## Features Implemented

### User Side
- **Registration & Email Verification:** Sign up with password policy validation; verification email link activates the account (with instant dev preview link when SMTP is unconfigured).
- **JWT Login & Forgot/Reset Password:** Role-aware JWT authentication and email reset-link flow.
- **Pizza Varieties & 4-Step Custom Pizza Builder:**
  1. Choose a pizza base (**5 options**)
  2. Choose a sauce (**5 options**)
  3. Choose a cheese type (**4 options**)
  4. Choose vegetables (**multiple select across 8 options**)
- **Order Summary & Razorpay Checkout (Test Mode):** Review cart items, quantities, GST, delivery address, and simulate/confirm Razorpay test payment (`Success` creates the order and decrements stock).
- **Real-Time Order Tracking:** Live status tracker (`Order Received` → `In Kitchen` → `Sent to Delivery`) updated instantaneously via Socket.IO WebSockets and polling fallback.

### Admin Side
- **Separate Admin Login (`/admin/login`):** Isolated from customer registration.
  - Default seeded credentials: `admin@pizzacraft.local` / `AdminPass123!` (configurable in `server/.env`).
- **Inventory Dashboard:** Displays live stock for bases, sauces, cheeses, and vegetables with manual stock editing.
- **Automatic Stock Decrement:** Every confirmed order atomically decrements ingredient stock in MongoDB.
- **Automated Low-Stock Email Alerts:** Scheduled `node-cron` monitor + post-order check emails the admin via `nodemailer` whenever any item drops below its threshold (default `20`).
- **Order Management Panel:** View all incoming orders and update order status in real time.

## How to Run Locally

1. Ensure **MongoDB** is running locally (default `mongodb://127.0.0.1:27017/oibsip_pizza_delivery`).
2. Copy `server/.env.example` to `server/.env` and customize secrets/keys if needed.
3. Install dependencies and start both backend (`:5000`) and frontend (`:5173`):
   ```bash
   npm install
   npm run install:all
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.
