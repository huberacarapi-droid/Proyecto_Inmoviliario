import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { FavoritesApi } from './services';
import { useAuth } from '@/store/auth';

/** Favoritos del inquilino con actualización optimista. */
export function useFavorites() {
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: ids = [] } = useQuery({
    queryKey: ['favorite-ids'],
    queryFn: FavoritesApi.ids,
    enabled: user?.role === 'TENANT',
  });
  const mutation = useMutation({
    mutationFn: FavoritesApi.toggle,
    onMutate: async (id: string) => {
      const prev = qc.getQueryData<string[]>(['favorite-ids']) ?? [];
      qc.setQueryData(['favorite-ids'], prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
      return { prev };
    },
    onSuccess: (r) => toast.success(r.favorite ? 'Guardado en favoritos' : 'Quitado de favoritos'),
    onError: (e, _id, ctx) => {
      qc.setQueryData(['favorite-ids'], ctx?.prev);
      toast.error(errorMessage(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
  const toggle = (id: string) => {
    if (!user) {
      toast('Inicia sesión para guardar favoritos', { icon: '🔒' });
      navigate('/login');
      return;
    }
    if (user.role !== 'TENANT') {
      toast('Los favoritos están disponibles para cuentas de inquilino');
      return;
    }
    mutation.mutate(id);
  };
  return { ids, isFavorite: (id: string) => ids.includes(id), toggle };
}
