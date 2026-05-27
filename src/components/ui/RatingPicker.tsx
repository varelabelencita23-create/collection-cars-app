import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { ratingsService } from '../../services/ratings.service';
import { useAuthStore } from '../../store/authStore';

interface RatingPickerProps {
  sellerId: string;
  isSelf?: boolean;
  onRated?: (averageRating: number, totalReviews: number) => void;
}

const LABELS = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];

export function RatingPicker({ sellerId, isSelf = false, onRated }: RatingPickerProps) {
  const { user } = useAuthStore();
  const [selected, setSelected] = useState(0);
  const [pressing, setPressing] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starAnims = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;
  const storageKey = `rating_${sellerId}_${user?.id ?? 'anon'}`;

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then(val => {
      if (val) {
        const star = parseInt(val, 10);
        if (star >= 1 && star <= 5) {
          setSelected(star);
          setAlreadyRated(true);
        }
      }
    });
  }, [storageKey]);

  if (isSelf) return null;

  const pulse = (idx: number) => {
    Animated.sequence([
      Animated.spring(starAnims[idx], {
        toValue: 1.4,
        useNativeDriver: true,
        friction: 3,
        tension: 200,
      }),
      Animated.spring(starAnims[idx], {
        toValue: 1,
        useNativeDriver: true,
        friction: 5,
      }),
    ]).start();
  };

  const handlePress = async (star: number) => {
    if (loading || submitted || alreadyRated) return;
    setSelected(star);
    pulse(star - 1);
    setLoading(true);
    setError(null);
    try {
      const result = await ratingsService.submit(sellerId, star);
      await AsyncStorage.setItem(storageKey, String(star));
      setSubmitted(true);
      onRated?.(result.averageRating, result.totalReviews);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 409) {
        await AsyncStorage.setItem(storageKey, String(star));
        setAlreadyRated(true);
      } else if (status === 400) {
        setError('No puedes calificarte a ti mismo.');
        setSelected(0);
      } else {
        setError('Error al enviar. Intenta de nuevo.');
        setSelected(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = loading || submitted || alreadyRated;
  const displayStar = pressing || selected;
  const label = LABELS[displayStar] ?? '';
  const showFilledStars = submitted || (alreadyRated && selected > 0);

  const headerText = submitted
    ? '¡Gracias por calificar!'
    : alreadyRated
    ? 'Ya calificaste esta tienda'
    : 'Califica esta tienda';

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{headerText}</Text>

      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = displayStar >= star;
          return (
            <Animated.View
              key={star}
              style={{ transform: [{ scale: starAnims[star - 1] }] }}
            >
              <TouchableOpacity
                onPress={() => handlePress(star)}
                onPressIn={() => !isDisabled && setPressing(star)}
                onPressOut={() => setPressing(0)}
                disabled={isDisabled}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={(showFilledStars ? displayStar >= star : filled) ? 'star' : 'star-outline'}
                  size={36}
                  color={(showFilledStars ? displayStar >= star : filled) || isDisabled ? Colors.accent : Colors.primaryLight}
                />
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {loading && (
          <ActivityIndicator
            size="small"
            color={Colors.accent}
            style={{ marginLeft: 8 }}
          />
        )}
      </View>

      {label && !submitted && !alreadyRated ? (
        <Text style={styles.labelText}>{label}</Text>
      ) : null}

      {(submitted || alreadyRated) && selected > 0 ? (
        <View style={styles.successRow}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
          <Text style={styles.successText}>
            {alreadyRated && !submitted ? 'Tu calificación: ' : 'Diste '}
            {selected} {selected === 1 ? 'estrella' : 'estrellas'}
          </Text>
        </View>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 20,
    paddingHorizontal: 20,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  header: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.1,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  labelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.accent,
    letterSpacing: 0.2,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  successText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.success,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    textAlign: 'center',
  },
});
