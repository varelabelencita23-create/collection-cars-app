import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

// ─── TabIcon (mismo look que el original, indicador y tint en blanco) ─────────
function TabIcon({
  iconOn,
  iconOff,
  focused,
}: {
  iconOn: keyof typeof Ionicons.glyphMap;
  iconOff: keyof typeof Ionicons.glyphMap;
  focused: boolean;
}) {
  return (
    <View style={ic.wrap}>
      <View style={[ic.box, focused && ic.boxOn]}>
        <Ionicons
          name={focused ? iconOn : iconOff}
          size={24}
          color={focused ? Colors.white : 'rgba(255,255,255,0.42)'}
        />
      </View>
      {focused && <View style={ic.dot} />}
    </View>
  );
}

const ic = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 3 },
  box:  { width: 40, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: 'rgba(255,255,255,0.13)' },
  // Indicador blanco (antes era Colors.accent / dorado)
  dot:  { width: 20, height: 2.5, borderRadius: 1.5, backgroundColor: Colors.white },
});

// ─── Geometría ────────────────────────────────────────────────────────────────
//
//  El container tiene SOLO la altura visible de la barra (BAR_H + insets.bottom).
//  El FAB y los glow rings sobresalen hacia ARRIBA con top negativo.
//  overflow:'visible' los hace visibles sin reservar espacio extra de pantalla.
//
//    ↑  glow outer  (top: -44)
//    ↑  glow inner  (top: -36)
//    ↑  FAB         (top: -30)  ← protruye 30 px sobre la barra
//  ══╪════ bar top (y=0) ═════════════════════════════════════════════════╪══
//    │  [Inicio] [Catálogo]   Añadir   [Productos]  [Perfil]             │
//    │                          ↑ label queda bajo el FAB                │
//  ══╪═════════════════════════════════════════════════════════════════════╪══

const FAB_SIZE = 60;
const FAB_R    = FAB_SIZE / 2;  // 30
const BAR_H    = 60;

// Glow rings centradas en y=0 (top de la barra)
const GLOW_IN  = FAB_SIZE + 12; // 72
const GLOW_OUT = FAB_SIZE + 28; // 88

// ─── Config de tabs ───────────────────────────────────────────────────────────
const TABS = [
  { route: 'home',        label: 'Inicio',    iconOn: 'home'      as const, iconOff: 'home-outline'      as const },
  { route: 'catalogs',    label: 'Catálogo',  iconOn: 'grid'      as const, iconOff: 'grid-outline'      as const },
  { route: 'add-product', label: 'Añadir',    fab: true as const },
  { route: 'my-products', label: 'Productos', iconOn: 'briefcase' as const, iconOff: 'briefcase-outline' as const },
  { route: 'profile',     label: 'Perfil',    iconOn: 'person'    as const, iconOff: 'person-outline'    as const },
] as const;

type Props = BottomTabBarProps & { profileBadge?: number };

// ─── Componente ───────────────────────────────────────────────────────────────
export function CustomTabBar({ state, navigation, insets, profileBadge }: Props) {
  // Solo la altura visible: el FAB sobresale sin reservar píxeles extra
  const barH = BAR_H + insets.bottom;
  const active = state.routes[state.index]?.name ?? '';

  function press(routeName: string) {
    const route = state.routes.find((r) => r.name === routeName);
    if (!route) return;
    const ev = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (active !== routeName && !ev.defaultPrevented) navigation.navigate(routeName as never);
  }

  return (
    // overflow:'visible' permite que el FAB y los glow rings salgan arriba
    // sin bloquear contenido de pantalla ni crear el rectángulo blanco
    <View style={{ height: barH, width: '100%', overflow: 'visible', backgroundColor: 'transparent' }}>

      {/* ── Barra (estilo original exacto) ─────────────────── */}
      <View style={[s.bar, { height: barH }]} />

      {/* ── Glow rings — centro en y=0 (top de la barra) ──── */}
      <View style={[s.glow, {
        width: GLOW_OUT, height: GLOW_OUT, borderRadius: GLOW_OUT / 2,
        top: -(GLOW_OUT / 2),   // -44
        alignSelf: 'center',
        backgroundColor: 'rgba(180,190,255,0.08)',
      }]} />
      <View style={[s.glow, {
        width: GLOW_IN, height: GLOW_IN, borderRadius: GLOW_IN / 2,
        top: -(GLOW_IN / 2),    // -36
        alignSelf: 'center',
        backgroundColor: 'rgba(180,190,255,0.16)',
      }]} />

      {/* ── Fila de tabs ─────────────────────────────────────── */}
      <View style={[s.row, { height: BAR_H }]}>
        {TABS.map((tab) => {
          const focused = active === tab.route;

          // Slot central: etiqueta pintada debajo del FAB
          // FAB bottom relativo al row top = FAB_R = 30 px (mitad inferior del FAB dentro de la barra)
          // Label con flex-end + paddingBottom:8 queda en row y≈39 → siempre debajo del FAB
          if (tab.route === 'add-product') {
            return (
              <View key="fab-slot" style={s.fabSlot}>
                <Text style={s.label}>{tab.label}</Text>
              </View>
            );
          }

          const isProfile = tab.route === 'profile';
          const badge = isProfile && (profileBadge ?? 0) > 0 ? profileBadge! : null;

          return (
            <TouchableOpacity
              key={tab.route}
              style={s.slot}
              onPress={() => press(tab.route)}
              activeOpacity={0.7}
            >
              <View>
                <TabIcon iconOn={tab.iconOn} iconOff={tab.iconOff} focused={focused} />
                {badge !== null && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{badge > 99 ? '99+' : String(badge)}</Text>
                  </View>
                )}
              </View>
              <Text style={s.label}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── FAB — sobresale 30 px arriba de la barra ─────────── */}
      <TouchableOpacity
        style={[s.fab, { top: -FAB_R, alignSelf: 'center' }]}
        onPress={() => press('add-product')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={32} color={Colors.primaryDark} />
      </TouchableOpacity>

    </View>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    backgroundColor: Colors.tabBarBg,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(196,162,74,0.22)',
    ...Platform.select({
      ios: {
        shadowColor: Colors.shadowGreen,
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.18,
        shadowRadius: 10,
      },
      android: { elevation: 14 },
    }),
  },
  glow: { position: 'absolute' },
  row: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    flexDirection: 'row',
    zIndex: 5,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  fabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.white,
    textAlign: 'center',
    marginBottom: 2,
  },
  fab: {
    position: 'absolute',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_R,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: { elevation: 14 },
    }),
  },
  badge: {
    position: 'absolute',
    top: -2, right: -4,
    minWidth: 16, height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: Colors.white, fontSize: 9, fontWeight: '700' },
});
