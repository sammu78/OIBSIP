import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { authenticate, signAuthToken } from '../middleware/auth.js';
import { sendEmail } from '../services/emailService.js';

const router = express.Router();

function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 8 && /\d/.test(password);
}

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    if (!isValidPassword(password)) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 8 characters and include at least 1 number.' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(24).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Explicitly force role: 'user' — admin accounts cannot be created via public registration
    await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: 'user',
      isVerified: false,
      verificationToken,
      verificationExpires,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email?token=${verificationToken}`;

    await sendEmail({
      to: cleanEmail,
      subject: 'Verify your PizzaCraft account',
      text: `Hi ${cleanName},\n\nVerify your email by opening this link:\n${verifyUrl}`,
      html: `<p>Hi ${cleanName},</p><p>Click below to verify your PizzaCraft account:</p><p><a href="${verifyUrl}">Verify Email Address</a></p>`,
    });

    return res.status(201).json({
      message: 'Registration successful! Please check your email to verify your account.',
      ...(isSmtpConfigured() ? {} : { devVerificationUrl: verifyUrl }),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
});

router.get('/verify-email/:token', async (req, res) => {
  try {
    const user = await User.findOne({
      verificationToken: req.params.token,
      verificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or has expired.' });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationExpires = null;
    await user.save();

    return res.json({ message: 'Email verified successfully! You can now sign in.' });
  } catch (err) {
    return res.status(500).json({ message: 'Verification failed.', error: err.message });
  }
});

router.post('/resend-verification', async (req, res) => {
  try {
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail, role: 'user' });
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }
    if (user.isVerified) {
      return res.json({ message: 'This email is already verified.' });
    }

    user.verificationToken = crypto.randomBytes(24).toString('hex');
    user.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email?token=${user.verificationToken}`;

    await sendEmail({
      to: cleanEmail,
      subject: 'Verify your PizzaCraft account',
      text: `Verify your email: ${verifyUrl}`,
      html: `<p>Click to verify: <a href="${verifyUrl}">Verify Email</a></p>`,
    });

    return res.json({
      message: 'Verification email resent.',
      ...(isSmtpConfigured() ? {} : { devVerificationUrl: verifyUrl }),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not resend verification email.', error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || user.role !== 'user') {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email address before logging in.',
        needsVerification: true,
      });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed.', error: err.message });
  }
});

router.post('/admin/login', async (req, res) => {
  try {
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: 'Admin email and password are required.' });
    }

    const admin = await User.findOne({ email: cleanEmail, role: 'admin' });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const token = signAuthToken(admin);
    return res.json({
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Admin login failed.', error: err.message });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const cleanEmail = String(req.body.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email: cleanEmail, role: 'user' });
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, a password reset link has been sent.',
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;

    await sendEmail({
      to: cleanEmail,
      subject: 'Reset your PizzaCraft password',
      text: `Reset your password using this link (valid for 1 hour):\n${resetUrl}`,
      html: `<p>Click below to reset your PizzaCraft password (valid for 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
    });

    return res.json({
      message: 'If an account exists for that email, a password reset link has been sent.',
      ...(isSmtpConfigured() ? {} : { devResetUrl: resetUrl }),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not process forgot password request.', error: err.message });
  }
});

router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password } = req.body;
    if (!isValidPassword(password)) {
      return res
        .status(400)
        .json({ message: 'New password must be at least 8 characters and include at least 1 number.' });
    }

    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({ message: 'Password updated successfully! You can now sign in.' });
  } catch (err) {
    return res.status(500).json({ message: 'Password reset failed.', error: err.message });
  }
});

router.get('/me', authenticate, (req, res) => {
  return res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

export default router;
