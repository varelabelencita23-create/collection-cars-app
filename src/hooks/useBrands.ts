import { useQuery } from '@tanstack/react-query';
import { brandsService, Brand } from '../services/brands.service';

export function useBrands() {
  const { data, isLoading, error } = useQuery<Brand[]>({
    queryKey: ['brands'],
    queryFn: () => brandsService.getAll(),
    staleTime: 0,
    retry: 2,
  });
  return {
    brands: Array.isArray(data) ? data : [],
    loading: isLoading,
    error: error ? 'No se pudieron cargar las marcas.' : null,
  };
}
