import { useQuery, useMutation } from '@tanstack/react-query';
import API from '../services/api';

/**
 * Request hints for a problem (mutation because it triggers on button click)
 */
export const useAIHints = () => {
  return useMutation({
    mutationFn: async ({ contestId, problemIndex, problemStatement }) => {
      const response = await API.post('/ai/hints', { contestId, problemIndex, problemStatement });
      return response.data?.data;
    },
  });
};

/**
 * Request editorial simplification for a problem
 */
export const useAIEditorial = () => {
  return useMutation({
    mutationFn: async ({ contestId, problemIndex, problemStatement }) => {
      const response = await API.post('/ai/editorial', { contestId, problemIndex, problemStatement });
      return response.data?.data;
    },
  });
};

/**
 * Fetch the personalized training roadmap (query enabled on demand)
 */
export const useAIRoadmap = (enabled = false) => {
  return useQuery({
    queryKey: ['aiRoadmap'],
    queryFn: async () => {
      const response = await API.get('/ai/roadmap');
      return response.data?.data || null;
    },
    enabled,
    staleTime: 30 * 60 * 1000, // Keep roadmap cached for 30 minutes
  });
};
