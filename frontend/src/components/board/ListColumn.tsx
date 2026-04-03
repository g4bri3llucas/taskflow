'use client';
import { useState, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Card, List } from '@/types';
import { CardItem } from './CardItem';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Plus, X, Trash2, MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Props {
  list: List;
  onCardCreated: (card: Card) => void;
  onListDeleted: () => void;
}

export function ListColumn({ list, onCardCreated, onListDeleted }: Props) {
  const { setNodeRef } = useDroppable({ id: list.id });
  const [addingCard, setAddingCard] = useState(false);
  const [cardTitle, setCardTitle] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [listTitle, setListTitle] = useState(list.title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const addCard = async () => {
    if (!cardTitle.trim()) return;
    try {
      const { data } = await api.post(`/api/lists/${list.id}/cards`, { title: cardTitle });
      onCardCreated(data);
      setCardTitle('');
      setAddingCard(false);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao criar card');
    }
  };

  const deleteList = async () => {
    try {
      await api.delete(`/api/lists/${list.id}`);
      onListDeleted();
      toast.success('Lista removida');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao remover lista');
    }
  };

  const saveListTitle = async () => {
    if (!listTitle.trim()) {
      setListTitle(list.title);
      setEditingTitle(false);
      return;
    }
    if (listTitle === list.title) {
      setEditingTitle(false);
      return;
    }
    try {
      await api.put(`/api/lists/${list.id}`, { title: listTitle });
      toast.success('Lista renomeada');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao renomear lista');
      setListTitle(list.title);
    } finally {
      setEditingTitle(false);
    }
  };

  return (
    <div className="w-72 flex-shrink-0 bg-slate-100 dark:bg-slate-800 rounded-xl shadow-sm flex flex-col max-h-[calc(100vh-140px)]">
      <div className="flex items-center justify-between p-3 pb-2">
        {editingTitle ? (
          <input
            ref={titleInputRef}
            value={listTitle}
            onChange={(e) => setListTitle(e.target.value)}
            onBlur={saveListTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveListTitle();
              if (e.key === 'Escape') {
                setListTitle(list.title);
                setEditingTitle(false);
              }
            }}
            className="flex-1 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded px-2 py-1 outline-none border border-violet-400"
            autoFocus
          />
        ) : (
          <h3
            className="font-semibold text-slate-700 dark:text-slate-200 text-sm cursor-text flex-1"
            onDoubleClick={() => setEditingTitle(true)}
            title="Clique duas vezes para editar"
          >
            {listTitle}
            <span className="ml-2 text-slate-400 font-normal">{list.cards.length}</span>
          </h3>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-1">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setEditingTitle(true)}>
              Renomear lista
            </DropdownMenuItem>
            <DropdownMenuItem onClick={deleteList} className="text-red-500">
              <Trash2 className="h-4 w-4 mr-2" /> Deletar lista
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div ref={setNodeRef} className="flex-1 overflow-y-auto px-2 space-y-2 pb-2">
        <SortableContext items={list.cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {list.cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onUpdated={(updatedCard) => {
                list.cards = list.cards.map((c) =>
                  c.id === updatedCard.id ? updatedCard : c
                );
              }}
              onDeleted={(cardId) => {
                list.cards = list.cards.filter((c) => c.id !== cardId);
                onListDeleted();
              }}
            />
          ))}
        </SortableContext>
      </div>

      <div className="p-2">
        {addingCard ? (
          <div className="space-y-2">
            <Input
              placeholder="Título do card"
              value={cardTitle}
              onChange={(e) => setCardTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCard()}
              autoFocus
              className="text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addCard} className="bg-violet-600 hover:bg-violet-700 text-xs">
                Adicionar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setAddingCard(false); setCardTitle(''); }}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAddingCard(true)}
            className="w-full flex items-center gap-2 p-2 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm transition-colors"
          >
            <Plus className="h-4 w-4" /> Adicionar card
          </button>
        )}
      </div>
    </div>
  );
}