import { Response } from 'express';
import { z } from 'zod';
import { CardService } from '../services/card.service';
import { AuthRequest } from '../middlewares/auth.middleware';

const cardService = new CardService();

const createSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  labels: z.array(z.string()).optional(),
  assigneeId: z.string().optional(),
});

const updateSchema = createSchema.partial().extend({
  dueDate: z.string().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});

const moveSchema = z.object({
  listId: z.string(),
  position: z.number(),
});

export class CardController {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = createSchema.parse(req.body);
      const card = await cardService.create(req.params.listId, req.userId!, data);
      res.status(201).json(card);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async findById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const card = await cardService.findById(req.params.id, req.userId!);
      res.json(card);
    } catch (error) {
      if (error instanceof Error) { res.status(404).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = updateSchema.parse(req.body);
      const card = await cardService.update(req.params.id, req.userId!, data);
      res.json(card);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await cardService.delete(req.params.id, req.userId!);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async move(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = moveSchema.parse(req.body);
      const card = await cardService.move(req.params.id, req.userId!, data);
      res.json(card);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async reorder(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { cards } = z.object({
        cards: z.array(z.object({ id: z.string(), position: z.number() })),
      }).parse(req.body);
      await cardService.reorder(req.params.listId, req.userId!, cards);
      res.status(204).send();
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }
}