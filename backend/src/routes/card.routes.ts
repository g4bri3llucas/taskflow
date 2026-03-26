import { Router } from 'express';
import { CardController } from '../controllers/card.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();
const cardController = new CardController();

router.use(authMiddleware);

router.post('/lists/:listId/cards', (req, res) => cardController.create(req, res));
router.get('/cards/:id', (req, res) => cardController.findById(req, res));
router.put('/cards/:id', (req, res) => cardController.update(req, res));
router.delete('/cards/:id', (req, res) => cardController.delete(req, res));
router.patch('/cards/:id/move', (req, res) => cardController.move(req, res));
router.put('/lists/:listId/cards/reorder', (req, res) => cardController.reorder(req, res));

export default router;