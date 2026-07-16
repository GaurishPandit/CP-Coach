import { useQuery } from '@tanstack/react-query';
import API from '../services/api';

/**
 * Fetch official finished contests list
 */
export const useContestList = () => {
  return useQuery({
    queryKey: ['contestList'],
    queryFn: async () => {
      const response = await API.get('/contest/list');
      return response.data?.data || [];
    },
    staleTime: 60 * 60 * 1000, // Cache list for 1 hour
  });
};

/**
 * Fetch detailed analysis of a contest for the user
 */
export const useContestAnalysis = (contestId) => {
  return useQuery({
    queryKey: ['contestAnalysis', contestId],
    queryFn: async () => {
      const response = await API.get(`/contest/${contestId}/analysis`);
      return response.data?.data || null;
    },
    enabled: !!contestId,
    staleTime: 5 * 60 * 1000, // Cache analysis for 5 minutes
  });
};
