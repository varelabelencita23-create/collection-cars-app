import { Image } from 'react-native';
import { Product } from '../services/products.service';

const demoImg1 = Image.resolveAssetSource(require('../../assets/demo-car-1.webp')).uri;
const demoImg2 = Image.resolveAssetSource(require('../../assets/demo-car-2.webp')).uri;
const demoImg3 = Image.resolveAssetSource(require('../../assets/autito-lamborghini.webp')).uri;
const demoImg4 = Image.resolveAssetSource(require('../../assets/autito-skate-grom.webp')).uri;
const demoImg5 = Image.resolveAssetSource(require('../../assets/autito-roller-toaster.webp')).uri;
const demoImg6 = Image.resolveAssetSource(require('../../assets/autito-braille-racer.jpg')).uri;

export const DEMO_PRODUCTS: Product[] = [
  {
    _id: 'demo1',
    title: 'Ferrari F40',
    description: 'Hot Wheels Ferrari F40 edición especial roja. Estado impecable, en caja original.',
    price: 12.50,
    stock: 3,
    images: [demoImg1],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', storeInfo: { storeName: 'TurboCollects', whatsappNumber: '5930000000' } },
  },
  {
    _id: 'demo2',
    title: 'Nissan Skyline GT-R R34',
    description: 'Hot Wheels Skyline GT-R R34 serie azul. Pieza de colección muy buscada.',
    price: 18.00,
    stock: 1,
    images: [demoImg2],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', storeInfo: { storeName: 'DiecastEcuador', whatsappNumber: '5930000001' } },
  },
  {
    _id: 'demo3',
    title: 'Lamborghini Huracán Sterrato',
    description: 'Hot Wheels Lamborghini Huracán Sterrato naranja con detalles negros. Versión off-road del icónico superdeportivo. En caja original.',
    price: 9.00,
    stock: 5,
    images: [demoImg3],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', storeInfo: { storeName: 'TurboCollects', whatsappNumber: '5930000000' } },
  },
  {
    _id: 'demo4',
    title: 'Skate Grom Tony Hawk',
    description: 'Hot Wheels Skate Grom edición especial Tony Hawk. Serie HW Sports. Coleccionable único para fans del skateboarding.',
    price: 8.50,
    stock: 2,
    images: [demoImg4],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', storeInfo: { storeName: 'DiecastEcuador', whatsappNumber: '5930000001' } },
  },
  {
    _id: 'demo5',
    title: 'Roller Toaster',
    description: 'Hot Wheels Roller Toaster de la serie Sweet Rides. Vehículo de fantasía con forma de tostadora. Pieza divertida y única.',
    price: 7.50,
    stock: 3,
    images: [demoImg5],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', storeInfo: { storeName: 'TurboCollects', whatsappNumber: '5930000000' } },
  },
  {
    _id: 'demo6',
    title: 'Braille Racer',
    description: 'Hot Wheels Braille Racer en blanco con llamas negras. Auto de carreras de fantasía. Coleccionable raro y buscado.',
    price: 6.00,
    stock: 1,
    images: [demoImg6],
    brand: 'Hot Wheels',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', storeInfo: { storeName: 'DiecastEcuador', whatsappNumber: '5930000001' } },
  },
];
