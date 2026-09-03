import { useQuery } from '@tanstack/react-query';
import api from '@/core/api/client';

export const userKeys = {
  all: ['users'],
  lists: () => [...userKeys.all, 'list'],
};

export const useUsersQuery = () => {
  return useQuery({
    queryKey: userKeys.lists(),
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
