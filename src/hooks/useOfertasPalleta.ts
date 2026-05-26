import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const STORAGE_KEY = 'ofertas_palleta_active';
export const OFERTA_PALLETA_QUERY_KEY = ['ofertasPalleta'] as const;

export function useOfertasPalleta() {
  const queryClient = useQueryClient();

  const { data: isActive = true } = useQuery({
    queryKey: OFERTA_PALLETA_QUERY_KEY,
    queryFn: async () => {
      const val = await AsyncStorage.getItem(STORAGE_KEY);
      return val !== 'false'; // default true — activo por defecto
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const toggle = async (newValue: boolean) => {
    queryClient.setQueryData(OFERTA_PALLETA_QUERY_KEY, newValue);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, newValue ? 'true' : 'false');
    } catch {}
  };

  return { isActive, toggle };
}
