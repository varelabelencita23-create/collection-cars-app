import { useQuery } from '@tanstack/react-query';
import { brandsService, Brand } from '../services/brands.service';

export function useBrands() {
  const { data, isLoading, error } = useQuery<Brand[]>({
    queryKey: ['brands'],
    queryFn: () => brandsService.getAll(),
    staleTime: 10 * 60 * 1000, // 10 min — brand catalog changes are admin-driven and rare
    gcTime: 30 * 60 * 1000,
  });
  return {
    brands: Array.isArray(data) ? data : [],
    loading: isLoading,
    error: error ? 'No se pudieron cargar las marcas.' : null,
  };
}
