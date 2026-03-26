import { Response } from 'express';
import { z } from 'zod';
import { CommentService } from '../services/comment.service';
import { AuthRequest } from '../middlewares/auth.middleware';

const commentService = new CommentService();

const contentSchema = z.object({
  content: z.string().min(1, 'Comentário não pode ser vazio'),
});

export class CommentController {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { content } = contentSchema.parse(req.body);
      const comment = await commentService.create(req.params.cardId, req.userId!, content);
      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async findByCard(req: AuthRequest, res: Response): Promise<void> {
    try {
      const comments = await commentService.findByCard(req.params.cardId, req.userId!);
      res.json(comments);
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { content } = contentSchema.parse(req.body);
      const comment = await commentService.update(req.params.id, req.userId!, content);
      res.json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await commentService.delete(req.params.id, req.userId!);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }
}