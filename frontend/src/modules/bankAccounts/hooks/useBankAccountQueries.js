import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { bankAccountService } from '../services/bankAccountService';

export const useBankAccountsQuery = (params = {}) => {
  return useQuery({
    queryKey: ['bank-accounts', params],
    queryFn: () => bankAccountService.getBankAccounts(params),
    placeholderData: keepPreviousData,
  });
};

export const useCreateBankAccountMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bankAccountService.createBankAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
  });
};

export const useUpdateBankAccountMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => bankAccountService.updateBankAccount(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
  });
};

export const useDeleteBankAccountMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bankAccountService.deleteBankAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
    },
  });
};
