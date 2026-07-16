import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';

export const useRevisionToday = () =>
  useQuery({
    queryKey: ['revisionToday'],
    queryFn: async () => {
      const r = await API.get('/revision/today');
      return r.data?.data || [];
    },
    staleTime: 60 * 1000,
  });

export const useRevisionAll = () =>
  useQuery({
    queryKey: ['revisionAll'],
    queryFn: async () => {
      const r = await API.get('/revision');
      return r.data?.data || [];
    },
    staleTime: 2 * 60 * 1000,
  });

export const usePracticeQueue = () =>
  useQuery({
    queryKey: ['practiceQueue'],
    queryFn: async () => {
      const r = await API.get('/revision/practice-queue');
      return r.data || { data: [], weakTopics: [] };
    },
    staleTime: 10 * 60 * 1000,
  });

export const useAddRevisionCard = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const r = await API.post('/revision', payload);
      return r.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['revisionToday'] });
      qc.invalidateQueries({ queryKey: ['revisionAll'] });
    },
  });
};

export const useSubmitReview = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, quality }) => {
      const r = await API.post(`/revision/${id}/review`, { quality });
      return r.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['revisionToday'] });
      qc.invalidateQueries({ queryKey: ['revisionAll'] });
    },
  });
};

export const useDeleteRevisionCard = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const r = await API.delete(`/revision/${id}`);
      return r.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['revisionToday'] });
      qc.invalidateQueries({ queryKey: ['revisionAll'] });
    },
  });
};

export const useAutoImport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (limit = 20) => {
      const r = await API.post('/revision/import', { limit });
      return r.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['revisionToday'] });
      qc.invalidateQueries({ queryKey: ['revisionAll'] });
    },
  });
};
