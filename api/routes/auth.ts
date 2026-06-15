import { Router } from 'express';
import { authenticate, verifyToken } from '../services/user-service.js';

const router = Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const result = authenticate(username, password);

  if (!result) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  res.json(result);
});

router.post('/verify', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  res.json({ user });
});

export default router;
