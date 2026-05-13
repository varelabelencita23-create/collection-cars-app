import React from 'react';
import HomeScreen from '../../src/screens/HomeScreen';

export { DEMO_PRODUCTS } from '../../src/constants/demoProducts';

export default function BuyerHome() {
  return <HomeScreen profileRoute="/(buyer)/profile" />;
}
