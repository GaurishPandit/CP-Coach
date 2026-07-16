import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import API from '../services/api';

/**
 * Fetch Codeforces profile and rating history for the logged-in user
 */
export const useCFProfile = (enabled = true) => {
  return useQuery({
    queryKey: ['cfProfile'],
    queryFn: async () => {
      const response = await API.get('/codeforces/profile-data');
      return response.data?.data || null;
    },
    enabled,
    staleTime: 10 * 60 * 1000, // 10 minutes stale time
  });
};

/**
 * Fetch the list of official Codeforces contests
 */
export const useCFContests = () => {
  return useQuery({
    queryKey: ['cfContests'],
    queryFn: async () => {
      const response = await API.get('/codeforces/contests');
      return response.data?.data || [];
    },
    staleTime: 30 * 60 * 1000, // 30 minutes stale time
  });
};

/**
 * Sync user submissions with Codeforces
 */
export const useCFSync = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await API.post('/codeforces/sync');
      return response.data?.data;
    },
    onSuccess: (data) => {
      // Invalidate and refetch profile cache to update stats
      queryClient.invalidateQueries({ queryKey: ['cfProfile'] });
    },
  });
};
