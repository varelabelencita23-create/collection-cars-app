/**
 * AdminStatsScreen — panel de estadísticas solo para ADMIN.
 * Lee datos reales en paralelo desde 7 endpoints existentes.
 * No modifica backend, no usa datos inventados, no rompe navegación.
 */
import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  memo,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { usersService } from '../services/users.service';
import { productsService } from '../services/products.service';
import { brandsService, Brand } from '../services/brands.service';
import { reportsService } from '../services/reports.service';
import { offersService } from '../services/offers.service';
import { sellerService } from '../services/seller.service';
import { suggestionsService } from '../services/suggestions.service';

// ─── Layout constants ─────────────────────────────────────────────────────────
// Used to pre-calculate animated bar pixel widths without onLayout overhead.
const { width: SW } = Dimensions.get('window');
const SCROLL_PAD   = 16;   // ScrollView contentContainerStyle padding
const CARD_PAD     = 16;   // Card internal padding (each side)
const CARD_INNER   = SW - SCROLL_PAD * 2 - CARD_PAD * 2;
// Brand row fixed columns: rank(22) + name(74) + count(26) + pct(30) + gaps(8×4=32)
const BRAND_TRACK  = Math.max(CARD_INNER - 22 - 74 - 26 - 30 - 32, 60);
// Segment bar fills full card inner width
const SEG_TRACK    = CARD_INNER;
const N_SECTIONS   = 6;
const HIT          = { top: 10, bottom: 10, left: 10, right: 10 } as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface SellerStats {
  total: number;
  active: number;      // isActive === true  (matches users.tsx logic exactly)
  paused: number;      // !isActive && sellerStatus === 'paused'
  suspended: number;   // !isActive && sellerStatus !== 'paused'
  withPhone: number | null; // null = field not exposed by API
}

interface RequestStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

interface ReportStats {
  total: number;
  pending: number;
  reviewed: number;
  dismissed: number;
}

interface PromoStats {
  offerTotal: number;
  offerActive: number;
  storeTotal: number;
  storeActive: number;
}

interface Snapshot {
  sellers: SellerStats;
  totalProducts: number;
  avgProductsPerSeller: number;
  topBrands: Brand[];
  totalBrands: number;
  brandsWithProducts: number;
  reports: ReportStats;
  requests: RequestStats;
  promos: PromoStats;
  totalSuggestions: number;
  fetchedAt: Date;
}

// ─── Data hook ────────────────────────────────────────────────────────────────

function useAdminStats() {
  const [data, setData]       = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, pRes, bRes, rRes, prRes, reqRes, sugRes] =
        await Promise.allSettled([
          usersService.getSellers(),
          productsService.getAll({ limit: 1, page: 1 }),
          brandsService.getAll(),
          reportsService.getAll(),
          offersService.getAllAdmin(),
          sellerService.getRequests(),
          suggestionsService.getAll(),
        ]);

      // ── Sellers (logic identical to users.tsx getSellerStatus) ──────────────
      const sellers = sRes.status === 'fulfilled' ? sRes.value : [];
      const hasPhone = sellers.some(
        s => (s as any).phone != null && String((s as any).phone).trim().length > 0,
      );
      const sellerStats: SellerStats = {
        total:     sellers.length,
        active:    sellers.filter(s => s.isActive).length,
        paused:    sellers.filter(s => !s.isActive && s.sellerStatus === 'paused').length,
        suspended: sellers.filter(s => !s.isActive && s.sellerStatus !== 'paused').length,
        withPhone: hasPhone
          ? sellers.filter(s => !!(s as any).phone?.trim()).length
          : null,
      };

      // ── Products ─────────────────────────────────────────────────────────────
      // limit=1 fetches only 1 product but returns the real `total` count for all.
      const totalProducts = pRes.status === 'fulfilled' ? (pRes.value.total ?? 0) : 0;

      // ── Brands ───────────────────────────────────────────────────────────────
      const brandList  = bRes.status === 'fulfilled' ? bRes.value : [];
      const realBrands = brandList.filter(b => !b.isSystemBrand);
      const topBrands  = [...realBrands]
        .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
        .slice(0, 6);

      // ── Reports ──────────────────────────────────────────────────────────────
      const reportList = rRes.status === 'fulfilled' ? rRes.value : [];
      const reports: ReportStats = {
        total:     reportList.length,
        pending:   reportList.filter(r => r.status === 'pending').length,
        reviewed:  reportList.filter(r => r.status === 'reviewed').length,
        dismissed: reportList.filter(r => r.status === 'dismissed').length,
      };

      // ── Promotions (type split, exclude platform defaults) ───────────────────
      const promoList  = prRes.status === 'fulfilled' ? prRes.value : [];
      const offers     = promoList.filter(p => !p.isDefault && p.type === 'offer');
      const featStores = promoList.filter(p => !p.isDefault && p.type === 'new_store');
      const promos: PromoStats = {
        offerTotal:  offers.length,
        offerActive: offers.filter(p => p.isActive).length,
        storeTotal:  featStores.length,
        storeActive: featStores.filter(p => p.isActive).length,
      };

      // ── Seller requests ───────────────────────────────────────────────────────
      const reqList = reqRes.status === 'fulfilled' ? reqRes.value : [];
      const requests: RequestStats = {
        total:    reqList.length,
        pending:  reqList.filter((r: any) => r.status === 'pending').length,
        approved: reqList.filter((r: any) => r.status === 'approved').length,
        rejected: reqList.filter((r: any) => r.status === 'rejected').length,
      };

      // ── Suggestions ───────────────────────────────────────────────────────────
      const sugList = sugRes.status === 'fulfilled' ? sugRes.value : [];

      setData({
        sellers: sellerStats,
        totalProducts,
        avgProductsPerSeller:
          sellerStats.total > 0
            ? Math.round((totalProducts / sellerStats.total) * 10) / 10
            : 0,
        topBrands,
        totalBrands:        realBrands.length,
        brandsWithProducts: realBrands.filter(b => (b.productCount ?? 0) > 0).length,
        reports,
        requests,
        promos,
        totalSuggestions: sugList.length,
        fetchedAt: new Date(),
      });
    } catch (err) {
      console.error('[AdminStats] load failed:', err);
      setError('No se pudieron cargar las estadísticas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, refresh: load };
}

// ─── AnimSection ──────────────────────────────────────────────────────────────

function animStyle(a: { o: Animated.Value; y: Animated.Value }) {
  return {
    opacity: a.o,
    transform: [{ translateY: a.y }],
  };
}

// ─── SectionHeader ────────────────────────────────────────────────────────────

const SectionHeader = memo(function SectionHeader({ title }: { title: string }) {
  return <Text style={s.sectionTitle}>{title}</Text>;
});

// ─── NumbersRow ───────────────────────────────────────────────────────────────

const NumbersRow = memo(function NumbersRow({
  cells,
}: {
  cells: { value: number | string; label: string; color?: string }[];
}) {
  return (
    <View style={s.numRow}>
      {cells.map((c, i) => (
        <React.Fragment key={c.label}>
          {i > 0 && <View style={s.numDivider} />}
          <View style={s.numCell}>
            <Text style={[s.numVal, c.color ? { color: c.color } : null]}>{c.value}</Text>
            <Text style={s.numLabel}>{c.label}</Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
});

// ─── AnimatedSegmentBar ───────────────────────────────────────────────────────

const AnimatedSegmentBar = memo(function AnimatedSegmentBar({
  segments,
  progress,
}: {
  segments: { label: string; value: number; color: string }[];
  progress: Animated.Value;
}) {
  const visible = segments.filter(seg => seg.value > 0);
  const total   = visible.reduce((acc, seg) => acc + seg.value, 0);
  if (visible.length === 0 || total === 0) return null;

  return (
    <View style={s.segWrap}>
      {/* Animated fill bar */}
      <View style={s.segTrack}>
        {visible.map(seg => {
          const targetW = (seg.value / total) * SEG_TRACK;
          return (
            <Animated.View
              key={seg.label}
              style={{
                height: '100%',
                backgroundColor: seg.color,
                width: progress.interpolate({
                  inputRange:  [0, 1],
                  outputRange: [0, targetW],
                  extrapolate: 'clamp',
                }),
              }}
            />
          );
        })}
      </View>
      {/* Legend */}
      <View style={s.segLegend}>
        {visible.map(seg => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <View key={seg.label} style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: seg.color }]} />
              <Text style={s.legendLabel}>{seg.label}</Text>
              <Text style={s.legendNum}>{seg.value}</Text>
              <Text style={s.legendPct}> · {pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

// ─── AnimatedBrandBar ─────────────────────────────────────────────────────────

// Brand bar colors: gold → navy gradient by rank
const BRAND_COLORS = [
  Colors.accent,
  '#4A7AC4',
  '#6C87B0',
  '#8A9DB8',
  Colors.primaryLight,
  Colors.textLight,
];

const AnimatedBrandBar = memo(function AnimatedBrandBar({
  name,
  count,
  max,
  rank,
  progress,
}: {
  name: string;
  count: number;
  max: number;
  rank: number;
  progress: Animated.Value;
}) {
  const pct      = max > 0 ? Math.max(count / max, 0.025) : 0.025;
  const barColor = BRAND_COLORS[Math.min(rank, BRAND_COLORS.length - 1)];
  const pctLabel = max > 0 ? `${Math.round((count / max) * 100)}%` : '0%';

  const barW = useMemo(
    () =>
      progress.interpolate({
        inputRange:  [0, 1],
        outputRange: [0, BRAND_TRACK * pct],
        extrapolate: 'clamp',
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pct],
  );

  return (
    <View style={s.brandRow}>
      <Text style={s.brandRank}>#{rank + 1}</Text>
      <Text style={s.brandName} numberOfLines={1}>{name}</Text>
      <View style={s.brandTrack}>
        <Animated.View
          style={{ height: '100%', borderRadius: 5, backgroundColor: barColor, width: barW }}
        />
      </View>
      <Text style={s.brandCount}>{count}</Text>
      {rank < 3 && <Text style={[s.brandPct, { color: barColor }]}>{pctLabel}</Text>}
    </View>
  );
});

// ─── InfoRow (platform) ───────────────────────────────────────────────────────

const InfoRow = memo(function InfoRow({
  icon,
  label,
  sub,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  sub: string;
  value: string | number;
  color: string;
}) {
  return (
    <View style={s.infoRow}>
      <View style={[s.infoIcon, { backgroundColor: `${color}1A` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={s.infoContent}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={s.infoSub}>{sub}</Text>
      </View>
      <Text style={[s.infoVal, { color }]}>{value}</Text>
    </View>
  );
});

// ─── PromoRow ─────────────────────────────────────────────────────────────────

const PromoRow = memo(function PromoRow({
  icon,
  label,
  active,
  total,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;
  return (
    <View style={s.promoRow}>
      <View style={[s.promoIcon, { backgroundColor: `${color}1A` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={s.promoLabel}>{label}</Text>
      <View style={s.promoRight}>
        <Text style={[s.promoActive, { color }]}>{active}</Text>
        <Text style={s.promoOf}> / {total}</Text>
        {total > 0 && <Text style={[s.promoPct, { color }]}> ({pct}%)</Text>}
      </View>
    </View>
  );
});

// ─── Screen ───────────────────────────────────────────────────────────────────

function fmt(d: Date) {
  return d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
}

export default function AdminStatsScreen() {
  const insets                        = useSafeAreaInsets();
  const { data, loading, error, refresh } = useAdminStats();
  const [refreshing, setRefreshing]   = useState(false);

  // Animation refs — created once, never re-created
  const sects = useRef(
    Array.from({ length: N_SECTIONS }, () => ({
      o: new Animated.Value(0),
      y: new Animated.Value(22),
    })),
  ).current;
  const barProg     = useRef(new Animated.Value(0)).current;
  const hasAnimated = useRef(false);

  // Trigger staggered entrance + bar animation once on first data load
  useEffect(() => {
    if (!data || hasAnimated.current) return;
    hasAnimated.current = true;

    const entrance = Animated.stagger(
      80,
      sects.map(a =>
        Animated.parallel([
          Animated.timing(a.o, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(a.y, {
            toValue: 0,
            tension: 75,
            friction: 11,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    const bars = Animated.timing(barProg, {
      toValue: 1,
      duration: 920,
      delay: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // width animation requires JS driver
    });

    const combo = Animated.parallel([entrance, bars]);
    combo.start();
    return () => combo.stop();
  }, [data]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const maxBrand = useMemo(
    () => Math.max(...(data?.topBrands.map(b => b.productCount ?? 0) ?? []), 1),
    [data?.topBrands],
  );

  // ── Shared header ─────────────────────────────────────────────────────────
  const headerEl = (
    <View style={s.header}>
      <TouchableOpacity style={s.hBtn} onPress={() => router.back()} hitSlop={HIT}>
        <Ionicons name="arrow-back" size={22} color={Colors.white} />
      </TouchableOpacity>
      <Text style={s.hTitle}>Estadísticas</Text>
      <TouchableOpacity
        style={s.hBtn}
        onPress={handleRefresh}
        disabled={loading}
        hitSlop={HIT}
      >
        <Ionicons
          name="refresh-outline"
          size={20}
          color={loading ? 'rgba(255,255,255,0.3)' : Colors.white}
        />
      </TouchableOpacity>
    </View>
  );

  // ── Loading (first load only) ─────────────────────────────────────────────
  if (loading && !data) {
    return (
      <View style={[s.root, { paddingTop: insets.top }]}>
        <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />
        {headerEl}
        <View style={s.center}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={s.centerSub}>Cargando estadísticas…</Text>
        </View>
      </View>
    );
  }

  // ── Error (no cached data to show) ───────────────────────────────────────
  if (error && !data) {
    return (
      <View style={[s.root, { paddingTop: insets.top }]}>
        <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />
        {headerEl}
        <View style={s.center}>
          <Ionicons name="cloud-offline-outline" size={54} color={Colors.error} />
          <Text style={s.centerTitle}>Sin conexión</Text>
          <Text style={s.centerSub}>{error}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={refresh}>
            <Ionicons name="refresh" size={15} color={Colors.primaryDark} />
            <Text style={s.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const d = data!;

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />
      {headerEl}

      <ScrollView
        style={s.scroller}
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 48 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
      >
        {/* ── 0: Hero summary card ──────────────────────────────────── */}
        <Animated.View style={animStyle(sects[0])}>
          <LinearGradient
            colors={['#253060', '#1C2340', '#0F1325']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            <View style={s.heroTop}>
              <View>
                <Text style={s.heroTitle}>Resumen de la plataforma</Text>
                <Text style={s.heroTime}>Actualizado {fmt(d.fetchedAt)}</Text>
              </View>
              <View style={s.heroBadge}>
                <Ionicons name="shield-checkmark-outline" size={12} color={Colors.accent} />
                <Text style={s.heroBadgeText}>Admin</Text>
              </View>
            </View>

            <View style={s.heroGrid}>
              <View style={s.heroCell}>
                <Text style={s.heroNum}>{d.sellers.total}</Text>
                <Text style={s.heroLabel}>Vendedores</Text>
              </View>
              <View style={s.heroDivider} />
              <View style={s.heroCell}>
                <Text style={[s.heroNum, { color: Colors.accent }]}>{d.totalProducts}</Text>
                <Text style={s.heroLabel}>Productos</Text>
              </View>
              <View style={s.heroDivider} />
              <View style={s.heroCell}>
                <Text style={s.heroNum}>{d.totalBrands}</Text>
                <Text style={s.heroLabel}>Marcas</Text>
              </View>
              <View style={s.heroDivider} />
              <View style={s.heroCell}>
                <Text
                  style={[
                    s.heroNum,
                    d.reports.pending > 0 ? { color: '#FF7070' } : null,
                  ]}
                >
                  {d.reports.pending}
                </Text>
                <Text style={s.heroLabel}>Rep. pend.</Text>
              </View>
            </View>

            <View style={s.heroAccent} />
          </LinearGradient>
        </Animated.View>

        {/* ── 1: Vendedores ────────────────────────────────────────── */}
        <Animated.View style={animStyle(sects[1])}>
          <SectionHeader title="Vendedores" />
          <View style={s.card}>
            <NumbersRow
              cells={[
                { value: d.sellers.total,     label: 'Total' },
                { value: d.sellers.active,    label: 'Activos',    color: Colors.success },
                { value: d.sellers.paused,    label: 'Pausados',   color: Colors.warning },
                { value: d.sellers.suspended, label: 'Suspendidos',color: Colors.error },
              ]}
            />
            {d.sellers.total > 0 && (
              <AnimatedSegmentBar
                segments={[
                  { label: 'Activos',     value: d.sellers.active,    color: Colors.success },
                  { label: 'Pausados',    value: d.sellers.paused,    color: Colors.warning },
                  { label: 'Suspendidos', value: d.sellers.suspended, color: Colors.error },
                ]}
                progress={barProg}
              />
            )}
            <View style={s.chips}>
              <View style={s.chip}>
                <Ionicons name="cube-outline" size={12} color={Colors.textSecondary} />
                <Text style={s.chipText}>
                  {d.avgProductsPerSeller} prod/vendedor promedio
                </Text>
              </View>
              {d.sellers.withPhone !== null && (
                <View style={s.chip}>
                  <Ionicons name="phone-portrait-outline" size={12} color={Colors.textSecondary} />
                  <Text style={s.chipText}>{d.sellers.withPhone} con teléfono</Text>
                </View>
              )}
            </View>
          </View>
        </Animated.View>

        {/* ── 2: Solicitudes ───────────────────────────────────────── */}
        <Animated.View style={animStyle(sects[2])}>
          <SectionHeader title="Solicitudes de vendedor" />
          <View style={s.card}>
            <NumbersRow
              cells={[
                { value: d.requests.total,    label: 'Total' },
                { value: d.requests.pending,  label: 'Pendientes',
                  color: d.requests.pending > 0 ? Colors.warning : undefined },
                { value: d.requests.approved, label: 'Aprobadas',  color: Colors.success },
                { value: d.requests.rejected, label: 'Rechazadas', color: Colors.error },
              ]}
            />
            {d.requests.total > 0 && (
              <AnimatedSegmentBar
                segments={[
                  { label: 'Pendientes', value: d.requests.pending,  color: Colors.warning },
                  { label: 'Aprobadas',  value: d.requests.approved, color: Colors.success },
                  { label: 'Rechazadas', value: d.requests.rejected, color: Colors.error },
                ]}
                progress={barProg}
              />
            )}
          </View>
        </Animated.View>

        {/* ── 3: Top marcas ────────────────────────────────────────── */}
        {d.topBrands.length > 0 && (
          <Animated.View style={animStyle(sects[3])}>
            <SectionHeader title="Top marcas por productos" />
            <View style={s.card}>
              <Text style={s.cardSub}>
                {d.brandsWithProducts} de {d.totalBrands} marcas con productos cargados
              </Text>
              {d.topBrands.map((brand, i) => (
                <React.Fragment key={brand._id}>
                  {i > 0 && <View style={s.divider} />}
                  <AnimatedBrandBar
                    name={brand.name}
                    count={brand.productCount ?? 0}
                    max={maxBrand}
                    rank={i}
                    progress={barProg}
                  />
                </React.Fragment>
              ))}
            </View>
          </Animated.View>
        )}

        {/* ── 4: Reportes ──────────────────────────────────────────── */}
        <Animated.View style={animStyle(sects[4])}>
          <SectionHeader title="Reportes de usuarios" />
          <View style={s.card}>
            <NumbersRow
              cells={[
                { value: d.reports.total,     label: 'Total' },
                { value: d.reports.pending,   label: 'Pendientes',
                  color: d.reports.pending > 0 ? Colors.error : undefined },
                { value: d.reports.reviewed,  label: 'Revisados',   color: Colors.success },
                { value: d.reports.dismissed, label: 'Descartados', color: Colors.textLight },
              ]}
            />
            {d.reports.total > 0 && (
              <AnimatedSegmentBar
                segments={[
                  { label: 'Pendientes',  value: d.reports.pending,   color: Colors.error },
                  { label: 'Revisados',   value: d.reports.reviewed,  color: Colors.success },
                  { label: 'Descartados', value: d.reports.dismissed, color: Colors.textLight },
                ]}
                progress={barProg}
              />
            )}
          </View>
        </Animated.View>

        {/* ── 5: Plataforma ────────────────────────────────────────── */}
        <Animated.View style={animStyle(sects[5])}>
          <SectionHeader title="Plataforma" />
          <View style={s.card}>
            <PromoRow
              icon="images-outline"
              label="Banners publicitarios"
              active={d.promos.offerActive}
              total={d.promos.offerTotal}
              color={Colors.accent}
            />
            <View style={s.divider} />
            <PromoRow
              icon="storefront-outline"
              label="Tiendas destacadas"
              active={d.promos.storeActive}
              total={d.promos.storeTotal}
              color={Colors.primaryMid}
            />
            <View style={s.divider} />
            <InfoRow
              icon="chatbubble-ellipses-outline"
              label="Sugerencias"
              sub="Mensajes recibidos de usuarios"
              value={d.totalSuggestions}
              color={Colors.info}
            />
          </View>
        </Animated.View>

        <Text style={s.footer}>
          Solo lectura · Tiempo real · Deslizá para actualizar
        </Text>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1, backgroundColor: Colors.background },
  scroller: { flex: 1 },

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
    elevation: 5,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
  },
  hBtn:  { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  hTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  // ── Full-screen states ────────────────────────────────────────────────────
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
  },
  centerTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  centerSub:   { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 19 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
    marginTop: 4,
  },
  retryText: { color: Colors.primaryDark, fontWeight: '700', fontSize: 14 },

  // ── Scroll ────────────────────────────────────────────────────────────────
  scroll: { padding: SCROLL_PAD, gap: 10 },

  // ── Section title ─────────────────────────────────────────────────────────
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: 2,
    marginTop: 8,
    marginBottom: 2,
  },

  // ── Hero ──────────────────────────────────────────────────────────────────
  hero: {
    borderRadius: 20,
    padding: 20,
    gap: 18,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroTitle: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.65)', letterSpacing: 0.3 },
  heroTime:  { fontSize: 11, color: 'rgba(255,255,255,0.38)', marginTop: 3 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(240,172,0,0.14)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(240,172,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.accent },
  heroGrid:    { flexDirection: 'row', alignItems: 'center' },
  heroCell:    { flex: 1, alignItems: 'center', gap: 5 },
  heroDivider: { width: 1, height: 44, backgroundColor: 'rgba(255,255,255,0.10)' },
  heroNum:     { fontSize: 30, fontWeight: '800', color: Colors.white, lineHeight: 34 },
  heroLabel:   { fontSize: 10, color: 'rgba(255,255,255,0.50)', fontWeight: '600' },
  heroAccent:  { height: 2, backgroundColor: Colors.accent, borderRadius: 1, opacity: 0.4 },

  // ── Card ──────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: CARD_PAD,
    gap: 14,
    elevation: 2,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardSub: { fontSize: 11, color: Colors.textLight, fontWeight: '500' },
  divider: { height: 1, backgroundColor: Colors.divider },

  // ── Numbers row ───────────────────────────────────────────────────────────
  numRow:     { flexDirection: 'row', alignItems: 'center' },
  numCell:    { flex: 1, alignItems: 'center', gap: 4 },
  numDivider: { width: 1, height: 42, backgroundColor: Colors.border },
  numVal:     { fontSize: 27, fontWeight: '800', color: Colors.textPrimary, lineHeight: 31 },
  numLabel:   { fontSize: 10, fontWeight: '600', color: Colors.textSecondary },

  // ── Segment bar ───────────────────────────────────────────────────────────
  segWrap: { gap: 10 },
  segTrack: {
    flexDirection: 'row',
    height: 11,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: Colors.background,
  },
  segLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot:  { width: 8, height: 8, borderRadius: 4 },
  legendLabel:{ fontSize: 11, color: Colors.textSecondary },
  legendNum:  { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  legendPct:  { fontSize: 10, color: Colors.textLight },

  // ── Meta chips ────────────────────────────────────────────────────────────
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.background,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },

  // ── Brand bars ────────────────────────────────────────────────────────────
  brandRow:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandRank:  { fontSize: 10, fontWeight: '700', color: Colors.textLight, width: 22 },
  brandName:  { fontSize: 12, fontWeight: '600', color: Colors.textPrimary, width: 74 },
  brandTrack: {
    flex: 1,
    height: 10,
    backgroundColor: Colors.background,
    borderRadius: 5,
    overflow: 'hidden',
  },
  brandCount: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, width: 26, textAlign: 'right' },
  brandPct:   { fontSize: 10, fontWeight: '600', width: 30, textAlign: 'right' },

  // ── Info row ──────────────────────────────────────────────────────────────
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  infoSub:   { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  infoVal:   { fontSize: 22, fontWeight: '800' },

  // ── Promo row ─────────────────────────────────────────────────────────────
  promoRow:   { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promoIcon:  { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  promoLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  promoRight: { flexDirection: 'row', alignItems: 'baseline' },
  promoActive:{ fontSize: 20, fontWeight: '800' },
  promoOf:    { fontSize: 12, color: Colors.textSecondary },
  promoPct:   { fontSize: 11, fontWeight: '600' },

  // ── Footer ────────────────────────────────────────────────────────────────
  footer: {
    fontSize: 11,
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: 10,
  },
});
