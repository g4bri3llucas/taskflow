import { prisma } from '../lib/prisma';

export class BoardService {
  async create(userId: string, data: { title: string; description?: string; color?: string }) {
    const board = await prisma.board.create({
      data: {
        ...data,
        members: {
          create: {
            userId,
            role: 'ADMIN',
          },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
        lists: true,
      },
    });
    return board;
  }

  async findAll(userId: string) {
    const boards = await prisma.board.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
        _count: { select: { lists: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return boards;
  }

  async findById(boardId: string, userId: string) {
    const board = await prisma.board.findFirst({
      where: {
        id: boardId,
        members: { some: { userId } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
        lists: {
          orderBy: { position: 'asc' },
          include: {
            cards: {
              orderBy: { position: 'asc' },
              include: {
                assignee: { select: { id: true, name: true, email: true, avatar: true } },
                _count: { select: { comments: true } },
              },
            },
          },
        },
      },
    });

    if (!board) throw new Error('Board não encontrado');
    return board;
  }

  async update(boardId: string, userId: string, data: { title?: string; description?: string; color?: string }) {
    await this.checkAdmin(boardId, userId);

    const board = await prisma.board.update({
      where: { id: boardId },
      data,
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
        },
      },
    });
    return board;
  }

  async delete(boardId: string, userId: string) {
    await this.checkAdmin(boardId, userId);
    await prisma.board.delete({ where: { id: boardId } });
  }

  async invite(boardId: string, userId: string, email: string) {
    await this.checkAdmin(boardId, userId);

    const invitedUser = await prisma.user.findUnique({ where: { email } });
    if (!invitedUser) throw new Error('Usuário não encontrado com esse email');

    const alreadyMember = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId: invitedUser.id, boardId } },
    });
    if (alreadyMember) throw new Error('Usuário já é membro deste board');

    const member = await prisma.boardUser.create({
      data: { userId: invitedUser.id, boardId, role: 'MEMBER' },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
    });
    return member;
  }

  async removeMember(boardId: string, userId: string, memberId: string) {
    await this.checkAdmin(boardId, userId);
    await prisma.boardUser.deleteMany({
      where: { boardId, userId: memberId },
    });
  }

  private async checkAdmin(boardId: string, userId: string) {
    const member = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId, boardId } },
    });
    if (!member || member.role !== 'ADMIN') {
      throw new Error('Apenas admins podem realizar esta ação');
    }
  }
}