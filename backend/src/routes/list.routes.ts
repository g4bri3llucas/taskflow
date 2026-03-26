import { Router } from 'express';
import { ListController } from '../controllers/list.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();
const listController = new ListController();

router.use(authMiddleware);

router.post('/boards/:boardId/lists', (req, res) => listController.create(req, res));
router.put('/lists/:id', (req, res) => listController.update(req, res));
router.delete('/lists/:id', (req, res) => listController.delete(req, res));
router.put('/boards/:boardId/lists/reorder', (req, res) => listController.reorder(req, res));

export default router;