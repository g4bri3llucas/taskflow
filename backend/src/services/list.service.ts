import { prisma } from '../lib/prisma';

export class ListService {
  async create(boardId: string, userId: string, title: string) {
    await this.checkMember(boardId, userId);

    const lastList = await prisma.list.findFirst({
      where: { boardId },
      orderBy: { position: 'desc' },
    });

    const position = lastList ? lastList.position + 1 : 0;

    const list = await prisma.list.create({
      data: { title, boardId, position },
      include: { cards: true },
    });
    return list;
  }

  async update(listId: string, userId: string, title: string) {
    const list = await prisma.list.findUnique({ where: { id: listId } });
    if (!list) throw new Error('Lista não encontrada');
    await this.checkMember(list.boardId, userId);

    return prisma.list.update({
      where: { id: listId },
      data: { title },
    });
  }

  async delete(listId: string, userId: string) {
    const list = await prisma.list.findUnique({ where: { id: listId } });
    if (!list) throw new Error('Lista não encontrada');
    await this.checkMember(list.boardId, userId);

    await prisma.list.delete({ where: { id: listId } });
  }

  async reorder(boardId: string, userId: string, lists: { id: string; position: number }[]) {
    await this.checkMember(boardId, userId);

    await Promise.all(
      lists.map(({ id, position }) =>
        prisma.list.update({ where: { id }, data: { position } })
      )
    );
  }

  private async checkMember(boardId: string, userId: string) {
    const member = await prisma.boardUser.findUnique({
      where: { userId_boardId: { userId, boardId } },
    });
    if (!member) throw new Error('Você não tem acesso a este board');
  }
}