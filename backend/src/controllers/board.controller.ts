import { Response } from 'express';
import { z } from 'zod';
import { BoardService } from '../services/board.service';
import { AuthRequest } from '../middlewares/auth.middleware';

const boardService = new BoardService();

const createSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional(),
  color: z.string().optional(),
});

export class BoardController {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = createSchema.parse(req.body);
      const board = await boardService.create(req.userId!, data);
      res.status(201).json(board);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async findAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const boards = await boardService.findAll(req.userId!);
      res.json(boards);
    } catch (error) {
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async findById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const board = await boardService.findById(req.params.id, req.userId!);
      res.json(board);
    } catch (error) {
      if (error instanceof Error) { res.status(404).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = createSchema.partial().parse(req.body);
      const board = await boardService.update(req.params.id, req.userId!, data);
      res.json(board);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await boardService.delete(req.params.id, req.userId!);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async invite(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const member = await boardService.invite(req.params.id, req.userId!, email);
      res.status(201).json(member);
    } catch (error) {
      if (error instanceof z.ZodError) { res.status(400).json({ error: error.errors[0].message }); return; }
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }

  async removeMember(req: AuthRequest, res: Response): Promise<void> {
    try {
      await boardService.removeMember(req.params.id, req.userId!, req.params.memberId);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) { res.status(400).json({ error: error.message }); return; }
      res.status(500).json({ error: 'Erro interno' });
    }
  }
}