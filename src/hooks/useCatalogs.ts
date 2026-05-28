import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { catalogsService, CatalogSummary } from '../services/catalogs.service';
import { extractApiError } from '../utils/extractApiError';

export function useCatalogs() {
  const [catalogs, setCatalogs] = useState<CatalogSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchMine = useCallback(async () => {
    setLoading(true);
    try {
      const data = await catalogsService.getMine();
      setCatalogs(data);
    } catch (err) {
      console.error('[useCatalogs] fetchMine failed:', err);
      Alert.alert('No se pudieron cargar los catálogos', extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const createCatalog = useCallback(async (formData: FormData): Promise<boolean> => {
    setSaving(true);
    try {
      const catalog = await catalogsService.create(formData);
      setCatalogs((prev) => [catalog, ...prev]);
      return true;
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'No se pudo crear el catálogo';
      Alert.alert('Error', msg);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const updateCatalog = useCallback(
    async (id: string, formData: FormData): Promise<boolean> => {
      setSaving(true);
      try {
        const updated = await catalogsService.update(id, formData);
        setCatalogs((prev) => prev.map((c) => (c._id === id ? updated : c)));
        return true;
      } catch (e: unknown) {
        const msg =
          (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'No se pudo actualizar el catálogo';
        Alert.alert('Error', msg);
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  const deleteCatalog = useCallback(async (id: string): Promise<boolean> => {
    try {
      await catalogsService.delete(id);
      setCatalogs((prev) => prev.filter((c) => c._id !== id));
      return true;
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'No se pudo eliminar el catálogo';
      Alert.alert('Error', msg);
      return false;
    }
  }, []);

  return { catalogs, loading, saving, fetchMine, createCatalog, updateCatalog, deleteCatalog };
}
