export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  createdAt: string;
}

export interface Board {
  id: string;
  title: string;
  description?: string | null;
  color: string;
  createdAt: string;
  members: BoardMember[];
  lists?: List[];
  _count?: { lists: number };
}

export interface BoardMember {
  id: string;
  role: 'ADMIN' | 'MEMBER';
  userId: string;
  boardId: string;
  user: User;
}

export interface List {
  id: string;
  title: string;
  position: number;
  boardId: string;
  cards: Card[];
}

export interface Card {
  id: string;
  title: string;
  description?: string | null;
  position: number;
  dueDate?: string | null;
  labels: string[];
  listId: string;
  assigneeId?: string | null;
  assignee?: User | null;
  _count?: { comments: number };
}

export interface Comment {
  id: string;
  content: string;
  cardId: string;
  authorId: string;
  createdAt: string;
  author: User;
}