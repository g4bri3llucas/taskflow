import { Router } from 'express';
import { BoardController } from '../controllers/board.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();
const boardController = new BoardController();

router.use(authMiddleware);

router.post('/', (req, res) => boardController.create(req, res));
router.get('/', (req, res) => boardController.findAll(req, res));
router.get('/:id', (req, res) => boardController.findById(req, res));
router.put('/:id', (req, res) => boardController.update(req, res));
router.delete('/:id', (req, res) => boardController.delete(req, res));
router.post('/:id/invite', (req, res) => boardController.invite(req, res));
router.delete('/:id/members/:memberId', (req, res) => boardController.removeMember(req, res));

export default router;