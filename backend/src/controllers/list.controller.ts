import { Response } from 'express';
import { z } from 'zod';
import { ListService } from '../services/list.service';
import { AuthRequest } from '../middlewares/auth.middleware';

const listService = new ListService();

export class ListController {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title } = z.object({ title: z.string().min(1) }).parse(req.body);
      const list = await listService.create(req.params.boardId, req.userId!, title);
      res.status(201).json(list);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title } = z.object({ title: z.string().min(1) }).parse(req.body);
      const list = await listService.update(req.params.id, req.userId!, title);
      res.json(list);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await listService.delete(req.params.id, req.userId!);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async reorder(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { lists } = z.object({
        lists: z.array(z.object({ id: z.string(), position: z.number() })),
      }).parse(req.body);
      await listService.reorder(req.params.boardId, req.userId!, lists);
      res.status(204).send();
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }
}