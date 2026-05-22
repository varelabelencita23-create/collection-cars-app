import api from './api';

export interface SellerRatingSummary {
  averageRating: number;
  totalReviews: number;
  name: string;
  storeName?: string;
}

export interface RatingResult {
  averageRating: number;
  totalReviews: number;
}

export const ratingsService = {
  submit: async (sellerId: string, rating: number): Promise<RatingResult> => {
    const { data } = await api.post<{
      success: boolean;
      averageRating: number;
      totalReviews: number;
    }>('/ratings', { sellerId, rating });
    return { averageRating: data.averageRating, totalReviews: data.totalReviews };
  },

  getSellerRating: async (sellerId: string): Promise<SellerRatingSummary> => {
    const { data } = await api.get<{
      success: boolean;
      rating: {
        sellerId: string;
        name: string;
        storeName?: string;
        averageRating: number;
        totalReviews: number;
      };
    }>(`/ratings/seller/${sellerId}`);
    return {
      averageRating: data.rating.averageRating,
      totalReviews: data.rating.totalReviews,
      name: data.rating.name,
      storeName: data.rating.storeName,
    };
  },
};
