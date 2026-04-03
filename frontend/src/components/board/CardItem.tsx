'use client';
import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card } from '@/types';
import { Calendar, MessageSquare, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CardModal } from './CardModal';

const LABEL_COLORS: Record<string, string> = {
  urgente: 'bg-red-100 text-red-700',
  backend: 'bg-blue-100 text-blue-700',
  frontend: 'bg-green-100 text-green-700',
  bug: 'bg-orange-100 text-orange-700',
  feature: 'bg-purple-100 text-purple-700',
};

interface Props {
  card: Card;
  isDragging?: boolean;
  onUpdated?: (card: Card) => void;
  onDeleted?: (cardId: string) => void;
}

export function CardItem({ card, isDragging, onUpdated, onDeleted }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging: isSortableDragging } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        onClick={() => !isSortableDragging && setModalOpen(true)}
        className={cn(
          'bg-white dark:bg-slate-700 rounded-lg p-3 shadow-sm cursor-pointer border border-transparent hover:border-violet-200 dark:hover:border-violet-700 transition-all',
          (isDragging || isSortableDragging) && 'opacity-50 shadow-lg scale-105'
        )}
      >
        {card.labels && card.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {card.labels.map((label) => (
              <span
                key={label}
                className={cn('text-xs px-2 py-0.5 rounded-full font-medium', LABEL_COLORS[label] || 'bg-slate-100 text-slate-600')}
              >
                {label}
              </span>
            ))}
          </div>
        )}

        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{card.title}</p>

        {card.description && (
          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{card.description}</p>
        )}

        <div className="flex items-center gap-3 mt-2">
          {card.dueDate && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Calendar className="h-3 w-3" />
              {new Date(card.dueDate).toLocaleDateString('pt-BR')}
            </span>
          )}
          {card._count && card._count.comments > 0 && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <MessageSquare className="h-3 w-3" />
              {card._count.comments}
            </span>
          )}
          {card.assignee && (
            <span className="flex items-center gap-1 text-xs text-slate-400 ml-auto">
              <User className="h-3 w-3" />
              {card.assignee.name.split(' ')[0]}
            </span>
          )}
        </div>
      </div>

      <CardModal
        card={card}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpdated={(updatedCard) => {
          setModalOpen(false);
          onUpdated?.(updatedCard);
        }}
        onDeleted={(cardId) => {
          onDeleted?.(cardId);
        }}
      />
    </>
  );
}