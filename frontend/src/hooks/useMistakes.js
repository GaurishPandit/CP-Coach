import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';

/**
 * Fetch all logged mistakes (optionally filtered by category)
 */
export const useMistakesList = (category = '') => {
  return useQuery({
    queryKey: ['mistakesList', category],
    queryFn: async () => {
      const response = await API.get('/mistakes', {
        params: category ? { category } : undefined,
      });
      return response.data?.data || [];
    },
    staleTime: 2 * 60 * 1000, // 2 minutes stale time
  });
};

/**
 * Fetch aggregate mistake statistics
 */
export const useMistakeStats = () => {
  return useQuery({
    queryKey: ['mistakeStats'],
    queryFn: async () => {
      const response = await API.get('/mistakes/stats');
      return response.data?.data || null;
    },
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Add a new mistake entry
 */
export const useCreateMistake = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (mistakeData) => {
      const response = await API.post('/mistakes', mistakeData);
      return response.data?.data;
    },
    onSuccess: () => {
      // Invalidate and trigger refetch of mistakes list and stats
      queryClient.invalidateQueries({ queryKey: ['mistakesList'] });
      queryClient.invalidateQueries({ queryKey: ['mistakeStats'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

/**
 * Delete a mistake entry
 */
export const useDeleteMistake = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const response = await API.delete(`/mistakes/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mistakesList'] });
      queryClient.invalidateQueries({ queryKey: ['mistakeStats'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};
