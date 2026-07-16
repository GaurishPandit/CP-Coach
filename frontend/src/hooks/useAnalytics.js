import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';

export const useAnalytics = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['analytics', user?._id],
    queryFn: async () => {
      const response = await API.get('/analytics/summary');
      return response.data?.data || null;
    },
    enabled: !!user?.cfHandle,
    staleTime: 5 * 60 * 1000, // 5 minute stale time
  });
};
