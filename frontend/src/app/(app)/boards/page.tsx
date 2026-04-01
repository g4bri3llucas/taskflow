'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { api } from '@/lib/api';
import { Board } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Plus, LogOut, Layout } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const COLORS = ['#7F77DD', '#1D9E75', '#D85A30', '#D4537E', '#378ADD', '#BA7517'];

export default function BoardsPage() {
  const router = useRouter();
  const { user, logout, loadFromStorage } = useAuthStore();
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadFromStorage();
    if (!localStorage.getItem('taskflow:token')) {
      router.push('/login');
      return;
    }
    fetchBoards();
  }, []);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  const fetchBoards = async () => {
    try {
      const { data } = await api.get('/api/boards');
      setBoards(data);
    } catch {
      toast.error('Erro ao carregar boards');
    } finally {
      setLoading(false);
    }
  };

  const createBoard = async () => {
    if (!title.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post('/api/boards', { title, color });
      setBoards((prev) => [data, ...prev]);
      setTitle('');
      setOpen(false);
      toast.success('Board criado com sucesso');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao criar board');
    } finally {
      setCreating(false);
    }
  };

  const deleteBoard = async (boardId: string) => {
    if (!confirm('Tem certeza que deseja apagar este board?')) return;
    try {
      await api.delete(`/api/boards/${boardId}`);
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
      toast.success('Board apagado');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao apagar board');
    }
  };

  const startEditing = (e: React.MouseEvent, board: Board) => {
    e.stopPropagation();
    setEditingId(board.id);
    setEditingTitle(board.title);
  };

  const saveTitle = async (boardId: string) => {
    if (!editingTitle.trim()) {
      setEditingId(null);
      return;
    }
    try {
      await api.put(`/api/boards/${boardId}`, { title: editingTitle });
      setBoards((prev) => prev.map((b) => b.id === boardId ? { ...b, title: editingTitle } : b));
      toast.success('Título atualizado');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Erro ao atualizar título');
    } finally {
      setEditingId(null);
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-violet-600">TaskFlow</h1>
        <div className="flex items-center gap-4">
          <span className="text-slate-600 dark:text-slate-300 text-sm">Olá, {user?.name}</span>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Meus Boards</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-violet-600 hover:bg-violet-700">
                <Plus className="h-4 w-4 mr-2" /> Novo Board
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar novo board</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <Input
                  placeholder="Nome do board"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createBoard()}
                />
                <div>
                  <p className="text-sm text-slate-600 mb-2">Cor</p>
                  <div className="flex gap-2">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setColor(c)}
                        className="w-8 h-8 rounded-full transition-transform hover:scale-110"
                        style={{
                          backgroundColor: c,
                          outline: color === c ? `3px solid ${c}` : 'none',
                          outlineOffset: '2px',
                        }}
                      />
                    ))}
                  </div>
                </div>
                <Button onClick={createBoard} disabled={creating} className="w-full bg-violet-600 hover:bg-violet-700">
                  {creating ? 'Criando...' : 'Criar Board'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {boards.length === 0 ? (
          <div className="text-center py-20">
            <Layout className="h-16 w-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">Nenhum board ainda</p>
            <p className="text-slate-400 text-sm mt-1">Crie seu primeiro board para começar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {boards.map((board) => (
              <div key={board.id} className="relative group">
                <button
                  onClick={() => editingId !== board.id && router.push(`/boards/${board.id}`)}
                  className="w-full text-left p-6 rounded-xl text-white font-medium hover:opacity-90 transition-opacity shadow-md"
                  style={{ backgroundColor: board.color }}
                >
                  {editingId === board.id ? (
                    <input
                      ref={editInputRef}
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onBlur={() => saveTitle(board.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveTitle(board.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-white/20 text-white placeholder-white/60 border border-white/40 rounded px-2 py-1 text-lg font-bold w-full outline-none"
                    />
                  ) : (
                    <h3
                      className="text-lg font-bold mb-1 cursor-text"
                      onDoubleClick={(e) => startEditing(e, board)}
                      title="Clique duas vezes para editar"
                    >
                      {board.title}
                    </h3>
                  )}
                  {board.description && (
                    <p className="text-white/80 text-sm mb-3">{board.description}</p>
                  )}
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-white/70 text-xs">{board._count?.lists || 0} listas</span>
                    <span className="text-white/70 text-xs">{board.members.length} membros</span>
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteBoard(board.id);
                  }}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 text-white rounded-lg p-1.5"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}