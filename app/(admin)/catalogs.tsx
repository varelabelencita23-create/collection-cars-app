import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useCatalogs } from '../../src/hooks/useCatalogs';
import { CatalogCard } from '../../src/components/catalog/CatalogCard';
import { CatalogFormModal } from '../../src/components/catalog/CatalogFormModal';
import { CatalogSummary } from '../../src/services/catalogs.service';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';

export default function AdminCatalogsScreen() {
  const insets = useSafeAreaInsets();
  const {
    catalogs,
    loading,
    saving,
    fetchMine,
    createCatalog,
    updateCatalog,
    deleteCatalog,
  } = useCatalogs();

  const [showModal, setShowModal] = useState(false);
  const [editingCatalog, setEditingCatalog] = useState<CatalogSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchMine();
    }, [fetchMine])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMine();
    setRefreshing(false);
  }, [fetchMine]);

  const openCreate = useCallback(() => {
    setEditingCatalog(null);
    setShowModal(true);
  }, []);

  const openEdit = useCallback((catalog: CatalogSummary) => {
    setEditingCatalog(catalog);
    setShowModal(true);
  }, []);

  const handleDelete = useCallback(
    (catalog: CatalogSummary) => {
      Alert.alert(
        'Eliminar catálogo',
        `¿Eliminar "${catalog.title}"? Esta acción no se puede deshacer.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: () => deleteCatalog(catalog._id),
          },
        ]
      );
    },
    [deleteCatalog]
  );

  const handleSave = useCallback(
    async (formData: FormData) => {
      let ok: boolean;
      if (editingCatalog) {
        ok = await updateCatalog(editingCatalog._id, formData);
      } else {
        ok = await createCatalog(formData);
      }
      if (ok) setShowModal(false);
    },
    [editingCatalog, createCatalog, updateCatalog]
  );

  const ListHeader = (
    <View style={styles.listHeader}>
      <Text style={styles.listHeaderTitle}>
        {catalogs.length > 0
          ? `${catalogs.length} ${catalogs.length === 1 ? 'catálogo' : 'catálogos'}`
          : 'Sin catálogos aún'}
      </Text>
    </View>
  );

  const EmptyComponent = (
    <View style={styles.empty}>
      <LinearGradient
        colors={[Colors.primaryMid, Colors.primaryDeep]}
        style={styles.emptyIconWrap}
      >
        <Ionicons name="albums-outline" size={42} color="rgba(196,162,74,0.55)" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>Sin catálogos</Text>
      <Text style={styles.emptySubtitle}>
        Organiza tus productos en colecciones visuales y compártelas con tus clientes.
      </Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={openCreate} activeOpacity={0.85}>
        <Ionicons name="add-circle-outline" size={18} color={Colors.accent} />
        <Text style={styles.emptyBtnText}>Crear primer catálogo</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && catalogs.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={Colors.headerGradient} style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.accentBar} />
            <Text style={styles.headerTitle}>Mis Catálogos</Text>
          </View>
          <TouchableOpacity onPress={openCreate} style={styles.headerBtn} activeOpacity={0.8}>
            <Ionicons name="add" size={22} color={Colors.accent} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* List */}
      <FlatList
        data={catalogs}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={catalogs.length > 0 ? ListHeader : null}
        ListEmptyComponent={loading ? null : EmptyComponent}
        contentContainerStyle={[
          styles.listContent,
          catalogs.length === 0 && styles.listContentEmpty,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primaryMid}
          />
        }
        renderItem={({ item }) => (
          <CatalogCard
            catalog={item}
            onPress={() => router.push(`/catalog/${item._id}` as never)}
            onEdit={() => openEdit(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      {/* FAB — only shown when there are already catalogs */}
      {catalogs.length > 0 && (
        <TouchableOpacity
          onPress={openCreate}
          style={[styles.fab, { bottom: insets.bottom + 20 }]}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={Colors.accentGradient}
            style={styles.fabGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="add" size={28} color={Colors.primaryDeep} />
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Create / Edit modal */}
      <CatalogFormModal
        visible={showModal}
        editing={editingCatalog}
        saving={saving}
        onClose={() => setShowModal(false)}
        onSave={handleSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },


  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    paddingTop: 12,
    minHeight: 72,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(196,162,74,0.12)',
  },

  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    paddingRight: 12,
  },

  accentBar: {
    width: 4,
    height: 24,
    borderRadius: 4,
    backgroundColor: Colors.accent,
    marginRight: 10,
  },

  headerTitle: {
    flexShrink: 1,
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },

  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(196,162,74,0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(196,162,74,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── List ────────────────────────────────────────────────────────────────────
  listContent: {
    paddingTop: 12,
    paddingBottom: 100,
  },
  listContentEmpty: {
    flex: 1,
  },
  listHeader: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  listHeaderTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },

  // ── Empty state ─────────────────────────────────────────────────────────────
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(196,162,74,0.25)',
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
  },

  // ── FAB ─────────────────────────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
  },
  fabGradient: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
