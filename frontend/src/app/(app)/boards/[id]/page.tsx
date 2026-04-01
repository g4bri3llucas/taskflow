'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { Board, List, Card } from '@/types';
import { ListColumn } from '@/components/board/ListColumn';
import { CardItem } from '@/components/board/CardItem';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { ArrowLeft, Plus, X } from 'lucide-react';

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { loadFromStorage } = useAuthStore();
  const [board, setBoard] = useState<Board | null>(null);
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [activeCard, setActiveCard] = useState<Card | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  }));

  useEffect(() => {
    loadFromStorage();
    fetchBoard();

    const socket = connectSocket();
    socket.emit('join-board', id);

    socket.on('card:created', ({ card, listId }: { card: Card; listId: string }) => {
      setLists((prev) => prev.map((l) =>
        l.id === listId ? { ...l, cards: [...l.cards, card] } : l
      ));
    });

    socket.on('card:updated', (card: Card) => {
      setLists((prev) => prev.map((l) => ({
        ...l,
        cards: l.cards.map((c) => c.id === card.id ? card : c),
      })));
    });

    socket.on('card:moved', ({ card, fromListId, toListId }: { card: Card; fromListId: string; toListId: string }) => {
      setLists((prev) => prev.map((l) => {
        if (l.id === fromListId) return { ...l, cards: l.cards.filter((c) => c.id !== card.id) };
        if (l.id === toListId) return { ...l, cards: [...l.cards.filter((c) => c.id !== card.id), card] };
        return l;
      }));
    });

    socket.on('card:deleted', ({ cardId, listId }: { cardId: string; listId: string }) => {
      setLists((prev) => prev.map((l) =>
        l.id === listId ? { ...l, cards: l.cards.filter((c) => c.id !== cardId) } : l
      ));
    });

    return () => {
      socket.emit('leave-board', id);
      socket.off('card:created');
      socket.off('card:updated');
      socket.off('card:moved');
      socket.off('card:deleted');
      disconnectSocket();
    };
  }, [id]);

  const fetchBoard = async () => {
    try {
      const { data } = await api.get(`/api/boards/${id}`);
      setBoard(data);
      setLists(data.lists || []);
    } catch {
      toast.error('Erro ao carregar board');
      router.push('/boards');
    } finally {
      setLoading(false);
    }
  };

  const addList = async () => {
    if (!newListTitle.trim()) return;
    try {
      const { data } = await api.post(`/api/boards/${id}/lists`, { title: newListTitle });
      setLists((prev) => [...prev, { ...data, cards: [] }]);
      setNewListTitle('');
      setAddingList(false);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao criar lista');
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const card = lists.flatMap((l) => l.cards).find((c) => c.id === event.active.id);
    if (card) setActiveCard(card);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeListId = lists.find((l) => l.cards.some((c) => c.id === active.id))?.id;
    const overListId = lists.find((l) => l.id === over.id || l.cards.some((c) => c.id === over.id))?.id;

    if (!activeListId || !overListId || activeListId === overListId) return;

    setLists((prev) => {
      const activeList = prev.find((l) => l.id === activeListId);
      const card = activeList?.cards.find((c) => c.id === active.id);
      if (!card) return prev;

      return prev.map((l) => {
        if (l.id === activeListId) return { ...l, cards: l.cards.filter((c) => c.id !== active.id) };
        if (l.id === overListId) return { ...l, cards: [...l.cards, { ...card, listId: overListId }] };
        return l;
      });
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);
    if (!over) return;

    const overListId = lists.find((l) => l.id === over.id || l.cards.some((c) => c.id === over.id))?.id;
    if (!overListId) return;

    const overList = lists.find((l) => l.id === overListId);
    const cardIndex = overList?.cards.findIndex((c) => c.id === active.id) ?? 0;

    try {
      await api.patch(`/api/cards/${active.id}/move`, {
        listId: overListId,
        position: cardIndex,
      });
    } catch {
      toast.error('Erro ao mover card');
      fetchBoard();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: board?.color + '22' }}>
      <header className="px-6 py-4 flex items-center gap-4 bg-black/10 backdrop-blur-sm">
        <Button variant="ghost" size="sm" onClick={() => router.push('/boards')} className="text-white hover:bg-white/20">
          <ArrowLeft className="h-4 w-4 mr-2" /> Boards
        </Button>
        <h1 className="text-xl font-bold text-white">{board?.title}</h1>
      </header>

      <div className="flex-1 overflow-x-auto p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full items-start">
            {lists.map((list) => (
              <ListColumn
                key={list.id}
                list={list}
                onCardCreated={(card) => {
                  setLists((prev) => prev.map((l) =>
                    l.id === list.id ? { ...l, cards: [...l.cards, card] } : l
                  ));
                }}
                onListDeleted={() => {
                  setLists((prev) => prev.filter((l) => l.id !== list.id));
                }}
              />
            ))}

            <div className="w-72 flex-shrink-0">
              {addingList ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl p-3 shadow-sm">
                  <Input
                    placeholder="Nome da lista"
                    value={newListTitle}
                    onChange={(e) => setNewListTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addList()}
                    autoFocus
                  />
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" onClick={addList} className="bg-violet-600 hover:bg-violet-700">
                      Adicionar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setAddingList(false); setNewListTitle(''); }}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingList(true)}
                  className="w-full flex items-center gap-2 p-3 rounded-xl bg-white/30 hover:bg-white/50 text-white font-medium transition-colors backdrop-blur-sm"
                >
                  <Plus className="h-4 w-4" /> Adicionar lista
                </button>
              )}
            </div>
          </div>

          <DragOverlay>
            {activeCard && <CardItem card={activeCard} isDragging />}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}