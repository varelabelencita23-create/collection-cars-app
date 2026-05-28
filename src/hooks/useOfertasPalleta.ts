import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const ACTIVE_KEY = 'ofertas_palleta_active';
const POSITION_KEY = 'ofertas_palleta_position';

export const OFERTA_PALLETA_QUERY_KEY = ['ofertasPalleta'] as const;
export const OFERTA_PALLETA_POSITION_QUERY_KEY = ['ofertasPalletaPosition'] as const;

export function useOfertasPalleta() {
  const queryClient = useQueryClient();

  const { data: isActive = true } = useQuery({
    queryKey: OFERTA_PALLETA_QUERY_KEY,
    queryFn: async () => {
      const val = await AsyncStorage.getItem(ACTIVE_KEY);
      return val !== 'false';
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const { data: position = 0 } = useQuery({
    queryKey: OFERTA_PALLETA_POSITION_QUERY_KEY,
    queryFn: async () => {
      const val = await AsyncStorage.getItem(POSITION_KEY);
      return val !== null ? parseInt(val, 10) : 0;
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const toggle = async (newValue: boolean) => {
    queryClient.setQueryData(OFERTA_PALLETA_QUERY_KEY, newValue);
    try {
      await AsyncStorage.setItem(ACTIVE_KEY, newValue ? 'true' : 'false');
    } catch {}
  };

  const setPosition = async (newPosition: number) => {
    queryClient.setQueryData(OFERTA_PALLETA_POSITION_QUERY_KEY, newPosition);
    try {
      await AsyncStorage.setItem(POSITION_KEY, String(newPosition));
    } catch {}
  };

  return { isActive, position, toggle, setPosition };
}
