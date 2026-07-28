import api from './api';
import { Config } from '../constants/config';

export async function correrDiagnosticoRed() {
  console.log("\n==================================================");
  console.log("🚀 INICIANDO DIAGNÓSTICO DE CONEXIÓN AL BACKEND");
  console.log("==================================================");

  // 1. Verificar la URL configurada
  console.log(`1. URL base configurada: "${Config.API_BASE_URL}"`);

  // 2. Prueba básica de internet (Fetch a Google)
  try {
    const googleRes = await fetch('https://google.com', { method: 'HEAD' });
    console.log(`✅ 2. Celular con internet: SÍ (Status: ${googleRes.status})`);
  } catch (e: any) {
    console.log(`❌ 2. Celular con internet: NO. Detalle: ${e.message}`);
    console.log("==================================================\n");
    return;
  }

  // 3. Prueba Fetch directo a Railway (Sintaxis nativa sin Axios)
  // `/api` is only the router prefix; it is not an API endpoint and a 404 there
  // is expected. Use the same public endpoint the Home screen consumes.
  const targetUrl = `${Config.API_BASE_URL}/api/products?limit=1`;
  try {
    const backRes = await fetch(targetUrl);
    console.log(`✅ 3. Conexión Fetch a Railway: SÍ (Status: ${backRes.status})`);
  } catch (e: any) {
    console.log(`❌ 3. Conexión Fetch a Railway: FALLÓ.`);
    console.log(`   Error exacto: ${e.message}`);
    console.log(`   Causa común: Falta el https://, URL mal tipeada o red bloqueada.`);
  }

  // 4. Prueba usando el Axios configurado de tu app (api.ts)
  try {
    const axiosRes = await api.get('/products', { params: { limit: 1 } });
    console.log(`✅ 4. Conexión Axios (api.ts): SÍ (Status: ${axiosRes.status})`);
  } catch (e: any) {
    console.log(`❌ 4. Conexión Axios (api.ts): FALLÓ.`);
    if (e.response) {
      console.log(`   El backend respondió un error: ${e.response.status}`);
      console.log(`   Mensaje del back: ${JSON.stringify(e.response.data)}`);
    } else if (e.request) {
      console.log(`   La petición se creó pero se perdió. Timeout o Interceptor roto.`);
    } else {
      console.log(`   Error previo al envío: ${e.message}`);
    }
  }
  console.log("==================================================\n");
}
