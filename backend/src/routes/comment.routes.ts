import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();
const commentController = new CommentController();

router.use(authMiddleware);

router.post('/cards/:cardId/comments', (req, res) => commentController.create(req, res));
router.get('/cards/:cardId/comments', (req, res) => commentController.findByCard(req, res));
router.put('/comments/:id', (req, res) => commentController.update(req, res));
router.delete('/comments/:id', (req, res) => commentController.delete(req, res));

export default router;