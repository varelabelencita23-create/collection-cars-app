import React, { useEffect } from 'react';
import MyProductsScreen from '../../src/screens/MyProductsScreen';
import { productsService } from '../../src/services/products.service';

export default function AdminMyProducts() {
  useEffect(() => {
    console.log('[Admin/MyProducts] Verificando endpoint GET /products/mine...');
    productsService.getMine()
      .then(res => {
        console.log('[Admin/MyProducts] Endpoint OK → total:', res.total, '| items recibidos:', res.items?.length ?? 0);
      })
      .catch(err => {
        console.log('[Admin/MyProducts] Endpoint FALLÓ →', err?.response?.status, err?.message);
      });
  }, []);

  return <MyProductsScreen addRoute="/(admin)/add-product" />;
}
