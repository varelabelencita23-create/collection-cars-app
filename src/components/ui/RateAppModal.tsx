import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../constants/colors';
import { openPlayStore } from '../../utils/appStore';

// ─── Auto-prompt rules ────────────────────────────────────────────────────────
// Shown automatically on the 3rd app launch. "Más tarde" asks again 5 launches
// later. Once the user rates (taps a star) or says "No, gracias", never again.

const STORAGE_KEY = 'rateAppPrompt.v1';
const FIRST_PROMPT_AT = 3;
const REMIND_EVERY = 5;

type PromptState = { launches: number; nextPromptAt: number; done: boolean };

// Count each app launch only once per JS session (Home can mount many times).
let launchCountedThisSession = false;

async function readState(): Promise<PromptState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) return { launches: 0, nextPromptAt: FIRST_PROMPT_AT, done: false, ...JSON.parse(raw) };
  } catch {}
  return { launches: 0, nextPromptAt: FIRST_PROMPT_AT, done: false };
}

async function writeState(state: PromptState): Promise<void> {
  try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

/** Returns [visible, setVisible] for the automatic "rate the app" prompt. */
export function useRateAppPrompt(): [boolean, (v: boolean) => void] {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (launchCountedThisSession) return;
    launchCountedThisSession = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      const state = await readState();
      if (state.done) return;
      const next = { ...state, launches: state.launches + 1 };
      await writeState(next);
      if (next.launches >= next.nextPromptAt) {
        // Small delay so the prompt doesn't cover the Home while it loads
        timer = setTimeout(() => setVisible(true), 2500);
      }
    })();

    return () => { if (timer) clearTimeout(timer); };
  }, []);

  return [visible, setVisible];
}

async function markDone() {
  const state = await readState();
  await writeState({ ...state, done: true });
}

async function remindLater() {
  const state = await readState();
  await writeState({ ...state, nextPromptAt: state.launches + REMIND_EVERY });
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function RateAppModal({ visible, onClose }: Props) {
  const [selected, setSelected] = useState(0);

  useEffect(() => { if (visible) setSelected(0); }, [visible]);

  const handleStar = (n: number) => {
    setSelected(n);
    markDone();
    // Brief pause so the user sees the stars fill before leaving the app
    setTimeout(() => {
      onClose();
      openPlayStore();
    }, 350);
  };

  const handleLater = () => { remindLater(); onClose(); };
  const handleNever = () => { markDone(); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={handleLater}>
      <View style={s.overlay}>
        <View style={s.card}>
          <View style={s.iconWrap}>
            <Ionicons name="car-sport" size={30} color={Colors.accent} />
          </View>
          <Text style={s.title}>¿Te gusta Cars Collections?</Text>
          <Text style={s.subtitle}>
            Tu opinión nos ayuda muchísimo. Toca una estrella para puntuarnos en Google Play.
          </Text>

          <View style={s.starsRow}>
            {[1, 2, 3, 4, 5].map(n => (
              <TouchableOpacity
                key={n}
                onPress={() => handleStar(n)}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={n <= selected ? 'star' : 'star-outline'}
                  size={38}
                  color={Colors.accent}
                />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={s.laterBtn} onPress={handleLater} activeOpacity={0.75}>
            <Text style={s.laterText}>Más tarde</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleNever} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={s.neverText}>No, gracias</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    alignItems: 'center',
    gap: 10,
    elevation: 12,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 19 },
  starsRow: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  laterBtn: {
    alignSelf: 'stretch',
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  neverText: { fontSize: 12, color: Colors.textLight, marginTop: 4, padding: 4 },
});
