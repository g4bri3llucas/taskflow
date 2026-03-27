import { prisma } from '../lib/prisma';
import { emitToBoard } from '../lib/socket';

export class CommentService {
  async create(cardId: string, userId: string, content: string) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true },
    });
    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);

    const comment = await prisma.comment.create({
      data: { content, cardId, authorId: userId },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });

    emitToBoard(card.list.boardId, 'comment:created', { comment, cardId });
    return comment;
  }

  async findByCard(cardId: string, userId: string) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: { list: true },
    });
    if (!card) throw new Error('Card não encontrado');
    await this.checkMember(card.list.boardId, userId);

    return prisma.comment.findMany({
      where: { cardId },
      orderBy: { createdAt: 'asc' },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });
  }

  async update(commentId: string, userId: string, content: string) {
    const comment = await prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new Error('Comentário não encontrado');
    if (comment.authorId !== userId) throw new Error('Apenas o autor pode editar o comentário');

    return prisma.comment.update({
      where: { id: commentId },
      data: { content },
      include: {
        author: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });
  }

  async delete(commentId: string, userId: string) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: { card: { include: { list: true } } },
    });
    if (!comment) throw new Error('Comentário não encontrado');

    const isMember = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId, boardId: comment.card.list.boardId } },
    });

    const isAuthor = comment.authorId === userId;
    const isAdmin = isMember?.role === 'ADMIN';

    if (!isAuthor && !isAdmin) {
      throw new Error('Sem permissão para deletar este comentário');
    }

    await prisma.comment.delete({ where: { id: commentId } });
  }

  private async checkMember(boardId: string, userId: string) {
    const member = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId, boardId } },
    });
    if (!member) throw new Error('Você não tem acesso a este board');
  }
}