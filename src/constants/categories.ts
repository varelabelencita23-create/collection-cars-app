export const PRODUCT_CATEGORIES = [
  'Mainline',
  'Premium',
  'Treasure Hunt',
  'Super Treasure Hunt',
  'Rare',
  'JDM',
  'Muscle Cars',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
