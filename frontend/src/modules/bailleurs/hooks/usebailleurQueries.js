import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { bailleurService } from '../services/bailleurService';

export const usebailleursQuery = (params = {}) => {
  return useQuery({
    queryKey: ['bailleurs', params],
    queryFn: () => bailleurService.getbailleurs(params),
    placeholderData: keepPreviousData,
  });
};

export const useCreatebailleurMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bailleurService.createbailleur,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Bailleurs'] });
    },
  });
};

export const useUpdatebailleurMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => bailleurService.updatebailleur(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Bailleurs'] });
    },
  });
};

export const useDeletebailleurMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bailleurService.deletebailleur,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Bailleurs'] });
    },
  });
};
