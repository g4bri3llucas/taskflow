'use client';
import { useEffect, useState } from 'react';
import { Card, Comment } from '@/types';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Calendar, MessageSquare, Tag, Trash2, User, X } from 'lucide-react';

const LABEL_COLORS: Record<string, string> = {
  urgente: 'bg-red-100 text-red-700',
  backend: 'bg-blue-100 text-blue-700',
  frontend: 'bg-green-100 text-green-700',
  bug: 'bg-orange-100 text-orange-700',
  feature: 'bg-purple-100 text-purple-700',
};

const AVAILABLE_LABELS = ['urgente', 'backend', 'frontend', 'bug', 'feature'];

interface Props {
  card: Card | null;
  open: boolean;
  onClose: () => void;
  onUpdated: (card: Card) => void;
  onDeleted: (cardId: string) => void;
}

export function CardModal({ card, open, onClose, onUpdated, onDeleted }: Props) {
  const { user } = useAuthStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [labels, setLabels] = useState<string[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    if (card) {
      setTitle(card.title);
      setDescription(card.description || '');
      setDueDate(card.dueDate ? new Date(card.dueDate).toISOString().split('T')[0] : '');
      setLabels(card.labels || []);
      fetchComments();
    }
  }, [card]);

  const fetchComments = async () => {
    if (!card) return;
    setLoadingComments(true);
    try {
      const { data } = await api.get(`/api/cards/${card.id}/comments`);
      setComments(data);
    } catch {
      toast.error('Erro ao carregar comentários');
    } finally {
      setLoadingComments(false);
    }
  };

  const saveCard = async () => {
    if (!card || !title.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/api/cards/${card.id}`, {
        title,
        description: description || null,
        dueDate: dueDate || null,
        labels,
      });
      onUpdated(data);
      toast.success('Card atualizado');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao salvar card');
    } finally {
      setSaving(false);
    }
  };

  const deleteCard = async () => {
    if (!card) return;
    if (!confirm('Tem certeza que deseja apagar este card?')) return;
    try {
      await api.delete(`/api/cards/${card.id}`);
      onDeleted(card.id);
      onClose();
      toast.success('Card apagado');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao apagar card');
    }
  };

  const toggleLabel = (label: string) => {
    setLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const addComment = async () => {
    if (!card || !newComment.trim()) return;
    try {
      const { data } = await api.post(`/api/cards/${card.id}/comments`, { content: newComment });
      setComments((prev) => [...prev, data]);
      setNewComment('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao comentar');
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      await api.delete(`/api/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao apagar comentário');
    }
  };

  if (!card) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">Detalhes do card</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Título */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Título</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 text-lg font-semibold border-0 border-b rounded-none px-0 focus-visible:ring-0"
              placeholder="Título do card"
            />
          </div>

          {/* Descrição */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
              Descrição
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 resize-none"
              placeholder="Adicione uma descrição..."
              rows={3}
            />
          </div>

          {/* Data de entrega */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Data de entrega
            </label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-48"
            />
          </div>

          {/* Etiquetas */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
              <Tag className="h-3 w-3" /> Etiquetas
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {AVAILABLE_LABELS.map((label) => (
                <button
                  key={label}
                  onClick={() => toggleLabel(label)}
                  className={`text-xs px-3 py-1 rounded-full font-medium border-2 transition-all ${
                    labels.includes(label)
                      ? `${LABEL_COLORS[label]} border-current`
                      : 'bg-slate-100 text-slate-500 border-transparent hover:border-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Botões */}
          <div className="flex gap-2 pt-2 border-t">
            <Button onClick={saveCard} disabled={saving} className="bg-violet-600 hover:bg-violet-700">
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
            <Button onClick={deleteCard} variant="destructive">
              <Trash2 className="h-4 w-4 mr-1" /> Apagar card
            </Button>
          </div>

          {/* Comentários */}
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
              <MessageSquare className="h-3 w-3" /> Comentários ({comments.length})
            </label>

            <div className="mt-3 flex gap-2">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Escreva um comentário..."
                rows={2}
                className="resize-none flex-1"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    addComment();
                  }
                }}
              />
              <Button onClick={addComment} size="sm" className="bg-violet-600 hover:bg-violet-700 self-end">
                Enviar
              </Button>
            </div>

            <div className="mt-4 space-y-3">
              {loadingComments ? (
                <p className="text-slate-400 text-sm">Carregando...</p>
              ) : comments.length === 0 ? (
                <p className="text-slate-400 text-sm">Nenhum comentário ainda.</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 group">
                    <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4 text-violet-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          {comment.author.name}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(comment.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{comment.content}</p>
                    </div>
                    {comment.author.id === user?.id && (
                      <button
                        onClick={() => deleteComment(comment.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}