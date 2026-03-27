import { prisma } from '../lib/prisma';
import { emitToBoard } from '../lib/socket';

interface CreateCardData {
  title: string;
  description?: string;
  dueDate?: string;
  labels?: string[];
  assigneeId?: string;
}

interface UpdateCardData {
  title?: string;
  description?: string;
  dueDate?: string | null;
  labels?: string[];
  assigneeId?: string | null;
}

interface MoveCardData {
  listId: string;
  position: number;
}

export class CardService {
  async create(listId: string, userId: string, data: CreateCardData) {
    const list = await prisma.list.findUnique({ where: { id: listId } });
    if (!list) throw new Error('Lista não encontrada');
    await this.checkMember(list.boardId, userId);

    const lastCard = await prisma.card.findFirst({
      where: { listId },
      orderBy: { position: 'desc' },
    });

    const position = lastCard ? lastCard.position + 1 : 0;

    const card = await prisma.card.create({
      data: {
        ...data,
        listId,
        position,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } },
      },
    });

    emitToBoard(list.boardId, 'card:created', { card, listId });
    return card;
  }

  async update(cardId: string, userId: string, data: UpdateCardData) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true },
    });
    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);

    const updated = await prisma.card.update({
      where: { id: cardId },
      data: {
        ...data,
        dueDate: data.dueDate === null ? null : data.dueDate ? new Date(data.dueDate) : undefined,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } },
      },
    });

    emitToBoard(card.list.boardId, 'card:updated', updated);
    return updated;
  }

  async delete(cardId: string, userId: string) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true },
    });
    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);

    await prisma.card.delete({ where: { id: cardId } });
    emitToBoard(card.list.boardId, 'card:deleted', { cardId, listId: card.listId });
  }

  async move(cardId: string, userId: string, data: MoveCardData) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true },
    });
    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);

    const targetList = await prisma.list.findUnique({ where: { id: data.listId } });
    if (!targetList) throw new Error('Lista de destino não encontrada');

    const updated = await prisma.card.update({
      where: { id: cardId },
      data: { listId: data.listId, position: data.position },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        _count: { select: { comments: true } },
      },
    });

    emitToBoard(card.list.boardId, 'card:moved', {
      card: updated,
      fromListId: card.listId,
      toListId: data.listId,
    });
    return updated;
  }

  async reorder(listId: string, userId: string, cards: { id: string; position: number }[]) {
    const list = await prisma.list.findUnique({ where: { id: listId } });
    if (!list) throw new Error('Lista não encontrada');
    await this.checkMember(list.boardId, userId);

    await Promise.all(
      cards.map(({ id, position }) =>
        prisma.card.update({ where: { id }, data: { position } })
      )
    );

    emitToBoard(list.boardId, 'cards:reordered', { listId, cards });
  }

  async findById(cardId: string, userId: string) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        assignee: { select: { id: true, name: true, email: true, avatar: true } },
        list: { include: { board: { include: { members: true } } } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, name: true, email: true, avatar: true } },
          },
        },
      },
    });

    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);
    return card;
  }

  private async checkMember(boardId: string, userId: string) {
    const member = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId, boardId } },
    });
    if (!member) throw new Error('Você não tem acesso a este board');
  }
}