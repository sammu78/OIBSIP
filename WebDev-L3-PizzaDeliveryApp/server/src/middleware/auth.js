import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export function signAuthToken(user) {
  const secret = process.env.JWT_SECRET || 'oibsip_dev_secret';
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    secret,
    { expiresIn: '7d' }
  );
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token is required.' });
    }

    const token = header.slice(7).trim();
    const secret = process.env.JWT_SECRET || 'oibsip_dev_secret';
    const payload = jwt.verify(token, secret);

    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid session user.' });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: `Access restricted to ${role} accounts.` });
    }
    return next();
  };
}
