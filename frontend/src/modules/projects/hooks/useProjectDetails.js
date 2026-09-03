import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/core/api/client';

export function useProjectDetails(projectId) {
  const queryClient = useQueryClient();

  const { data: projectData, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => {
      const res = await api.get(`/projects/${projectId}`);
      return res.data.data;
    },
    enabled: !!projectId
  });

  const { data: report, isLoading: reportLoading } = useQuery({
    queryKey: ['report', projectId],
    queryFn: async () => {
      const res = await api.get(`/finance/report?projectId=${projectId}`);
      return res.data;
    },
    enabled: !!projectId
  });

  const { data: periods = [], isLoading: periodsLoading } = useQuery({
    queryKey: ['report-periods', projectId],
    queryFn: async () => {
      const res = await api.get(`/finance/report-periods?projectId=${projectId}`);
      return res.data.data;
    },
    enabled: !!projectId
  });

  const updateProjectMutation = useMutation({
    mutationFn: (payload) => api.put(`/projects/${projectId}`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project', projectId] })
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${projectId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] })
  });

  const addPeriodMutation = useMutation({
    mutationFn: (payload) => api.post('/finance/report-periods', { ...payload, projectId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['report-periods', projectId] })
  });

  const updatePeriodMutation = useMutation({
    mutationFn: ({ periodId, payload }) => api.put(`/finance/report-periods/${periodId}`, { ...payload, projectId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['report-periods', projectId] })
  });

  const deletePeriodMutation = useMutation({
    mutationFn: (periodId) => api.delete(`/finance/report-periods/${periodId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['report-periods', projectId] })
  });

  return {
    project: projectData,
    report,
    periods,
    loading: projectLoading || reportLoading || periodsLoading,
    error: projectError ? projectError.message : null,
    fetchDetails: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['report', projectId] });
      queryClient.invalidateQueries({ queryKey: ['report-periods', projectId] });
    },
    updateProject: updateProjectMutation.mutateAsync,
    deleteProject: deleteProjectMutation.mutateAsync,
    addPeriod: addPeriodMutation.mutateAsync,
    updatePeriod: (periodId, payload) => updatePeriodMutation.mutateAsync({ periodId, payload }),
    deletePeriod: deletePeriodMutation.mutateAsync
  };
}
