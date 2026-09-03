import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { financeService } from '@/modules/finance/services/financeService';

export const financeKeys = {
  budgetLines: (projectId) => ['budgetLines', projectId],
  budgetTransfers: (projectId) => ['budgetTransfers', projectId],
  operations: (projectId, page = 1, limit = 50, filters = {}) => ['operations', projectId, page, limit, filters],
  reportPeriods: (projectId) => ['reportPeriods', projectId],
  report: (projectId, periodId) => ['report', projectId, periodId],
  stats: (projectId) => ['stats', projectId],
  tranches: (projectId) => ['tranches', projectId],
  trancheAllocations: (trancheId) => ['trancheAllocations', trancheId],
};

// --- BUDGET LINES ---
export const useBudgetLinesQuery = (projectId) => {
  return useQuery({
    queryKey: financeKeys.budgetLines(projectId),
    queryFn: () => financeService.getBudgetLines(projectId),
    enabled: !!projectId,
  });
};

export const useCreateBudgetLineMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: financeService.createBudgetLine,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] }); // Invalidate all reports
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useUpdateBudgetLineMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => financeService.updateBudgetLine(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.data.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.data.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useDeleteBudgetLineMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, projectId }) => financeService.deleteBudgetLine(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useTransferBudgetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => financeService.transferBudget(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetTransfers(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useBudgetTransfersQuery = (projectId) => {
  return useQuery({
    queryKey: financeKeys.budgetTransfers(projectId),
    queryFn: () => financeService.getBudgetTransfers(projectId),
    enabled: !!projectId,
  });
};

// --- OPERATIONS ---
export const useOperationsQuery = (projectId, page = 1, limit = 5, filters = {}, search = '') => {
  return useQuery({
    queryKey: ['operations', projectId, page, limit, filters, search],
    queryFn: async () => {
      if (!projectId) return { operations: [], totalPages: 1, currentPage: 1 };
      return financeService.getOperations(projectId, page, limit, filters, search);
    },
    enabled: !!projectId,
    placeholderData: keepPreviousData,
  });
};

export const useCreateOperationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: financeService.createOperation,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['operations', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useUpdateOperationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => financeService.updateOperation(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['operations', variables.data.projectId] });
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.data.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.data.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useDeleteOperationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, projectId }) => financeService.deleteOperation(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['operations', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

// --- TRANCHES ---
export const useTranchesQuery = (projectId) => {
  return useQuery({
    queryKey: financeKeys.tranches(projectId),
    queryFn: () => financeService.getTranches(projectId),
    enabled: !!projectId,
  });
};

export const useCreateTrancheMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: financeService.createTranche,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.tranches(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['operations', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useUpdateTrancheMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => financeService.updateTranche(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.tranches(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['operations', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useDeleteTrancheMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, projectId }) => financeService.deleteTranche(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.tranches(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['operations', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useTrancheAllocationsQuery = (trancheId) => {
  return useQuery({
    queryKey: financeKeys.trancheAllocations(trancheId),
    queryFn: () => financeService.getTrancheAllocations(trancheId),
    enabled: !!trancheId,
  });
};

export const useAllocateTrancheMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ trancheId, allocations }) => financeService.allocateTranche(trancheId, allocations),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.trancheAllocations(variables.trancheId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.tranches(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.budgetLines(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: financeKeys.stats(variables.projectId) });
      queryClient.invalidateQueries({ queryKey: ['report'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

// --- REPORTS & STATS ---
export const useReportPeriodsQuery = (projectId) => {
  return useQuery({
    queryKey: financeKeys.reportPeriods(projectId),
    queryFn: () => financeService.getReportPeriods(projectId),
    enabled: !!projectId,
  });
};

export const useReportQuery = (projectId, periodId) => {
  return useQuery({
    queryKey: financeKeys.report(projectId, periodId),
    queryFn: () => financeService.getReport(projectId, periodId),
  });
};

export const useDashboardStatsQuery = (projectId) => {
  return useQuery({
    queryKey: financeKeys.stats(projectId),
    queryFn: () => financeService.getDashboardStats(projectId),
  });
};

// ── Budget Alerts ─────────────────────────────────────────────────────────────
export const useBudgetAlertsQuery = (projectId, threshold = 80) => {
  return useQuery({
    queryKey: ['budgetAlerts', projectId, threshold],
    queryFn: () => financeService.getBudgetAlerts(projectId, threshold),
    enabled: !!projectId,
    refetchInterval: 60_000, // refresh every minute
  });
};

// ── Pièces Justificatives (Attachments) ──────────────────────────────────────
export const useUploadAttachmentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId, file }) => financeService.uploadAttachment(operationId, file),
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['operations'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};

export const useDeleteAttachmentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId, fileId }) => financeService.deleteAttachment(operationId, fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['operations'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
};
