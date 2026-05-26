import MyProductsScreen from '../../src/screens/MyProductsScreen';

export default function AdminMyProducts() {
  return <MyProductsScreen addRoute="/(admin)/add-product" backRoute="/(admin)/profile" />;
}
