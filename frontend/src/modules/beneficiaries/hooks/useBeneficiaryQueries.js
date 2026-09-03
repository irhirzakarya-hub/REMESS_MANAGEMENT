import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { beneficiaryService } from '../services/beneficiaryService';

export const useBeneficiariesQuery = (params = {}) => {
  return useQuery({
    queryKey: ['beneficiaries', params],
    queryFn: () => beneficiaryService.getBeneficiaries(params),
    placeholderData: keepPreviousData,
  });
};

export const useCreateBeneficiaryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: beneficiaryService.createBeneficiary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
    },
  });
};

export const useUpdateBeneficiaryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => beneficiaryService.updateBeneficiary(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
    },
  });
};

export const useDeleteBeneficiaryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: beneficiaryService.deleteBeneficiary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
    },
  });
};
