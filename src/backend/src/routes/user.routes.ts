import { Router } from 'express';

const router = Router();

// User routes
router.get('/me', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

router.put('/me', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

router.get('/:id', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

router.get('/:id/ratings', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

export default router;
