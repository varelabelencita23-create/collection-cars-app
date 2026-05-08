import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { ProductCard } from './ProductCard';
import { Product } from '../../services/products.service';

interface ProductGridProps {
  products: Product[];
  favoriteIds?: string[];
  onFavoriteToggle?: (id: string) => void;
  ListHeaderComponent?: React.ReactElement | null;
}

export function ProductGrid({
  products,
  favoriteIds = [],
  onFavoriteToggle,
  ListHeaderComponent,
}: ProductGridProps) {
  return (
    <FlatList
      data={products}
      keyExtractor={(item) => item._id}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.container}
      ListHeaderComponent={ListHeaderComponent}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <ProductCard
          product={item}
          isFavorite={favoriteIds.includes(item._id)}
          onFavoriteToggle={onFavoriteToggle}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 16,
  },
  row: {
    gap: 16,
  },
});
