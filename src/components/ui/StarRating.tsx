import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

interface StarRatingProps {
  rating: number;
  totalReviews?: number;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  noReviewsLabel?: boolean;
}

const SIZES = { sm: 12, md: 15, lg: 20 };
const TEXT_SIZES = { sm: 11, md: 13, lg: 15 };

function starName(star: number, rating: number): 'star' | 'star-half' | 'star-outline' {
  if (star <= Math.floor(rating)) return 'star';
  if (star - rating > 0 && star - rating < 1) return 'star-half';
  return 'star-outline';
}

export function StarRating({
  rating,
  totalReviews,
  size = 'md',
  showCount = true,
  noReviewsLabel = false,
}: StarRatingProps) {
  const iconSize = SIZES[size];
  const textSize = TEXT_SIZES[size];
  const hasRating = rating > 0 && (totalReviews ?? 0) > 0;

  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={hasRating ? starName(star, rating) : 'star-outline'}
          size={iconSize}
          color={hasRating ? Colors.accent : Colors.primaryLight}
        />
      ))}
      {hasRating ? (
        <>
          <Text style={[styles.number, { fontSize: textSize }]}>
            {rating.toFixed(1)}
          </Text>
          {showCount && totalReviews !== undefined && (
            <Text style={[styles.count, { fontSize: textSize - 1 }]}>
              ({totalReviews} {totalReviews === 1 ? 'reseña' : 'reseñas'})
            </Text>
          )}
        </>
      ) : noReviewsLabel ? (
        <Text style={[styles.count, { fontSize: textSize - 1 }]}>Sin reseñas</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  number: {
    fontWeight: '700',
    color: Colors.textPrimary,
    marginLeft: 2,
  },
  count: {
    color: Colors.textSecondary,
    fontWeight: '500',
  },
});
