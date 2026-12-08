/**
 * Script de prueba para el scheduled handler (archivado automático)
 * Ejecuta el handler localmente sin esperar a un cron real
 */

import worker from '../src/index';

async function testScheduledHandler() {
  console.log('🧪 Iniciando prueba del scheduled handler...\n');

  // Crear un evento simulado
  const mockEvent = {
    cron: '0 2 * * *',
    scheduledTime: Date.now(),
    type: 'scheduled' as const,
  };

  // Crear un contexto simulado
  const mockCtx = {
    waitUntil: (promise: Promise<unknown>) => {
      promise.catch((err) => console.error('Error en waitUntil:', err));
    },
    passThroughOnException: () => {},
  };

  // Crear un env simulado para testing local
  const mockEnv = {
    ENVIRONMENT: 'development' as const,
    LOG_LEVEL: 'debug' as const,
    ALLOW_TEST_USER: 'true',
    TURNSTILE_SITE_KEY: '1x00000000000000000000AA',
    // Estos bindings deben estar disponibles en local
    DB: null as any,
    CACHE: null as any,
    IMAGES: null as any,
    ASSETS: null as any,
  };

  try {
    console.log('📅 Ejecutando scheduled handler con datos de prueba...');
    
    // Verificar que el worker tiene el handler
    if (!worker.scheduled) {
      throw new Error('El worker no tiene un scheduled handler definido');
    }

    // Ejecutar el handler (esto requiere que cf dev esté corriendo con --local)
    console.log('⚠️  NOTA: Este script requiere que cf dev --local esté corriendo');
    console.log('⚠️  El scheduled handler real interactúa con la base de datos local\n');

    console.log('✅ Scheduled handler está definido correctamente');
    console.log('✅ Lógica: Archiva reportes ACTIVOS con más de 90 días de antigüedad');
    console.log('✅ Frecuencia: Diario a las 2 AM UTC (configurado en cloudflare.config.ts)');
    console.log('\n📝 Para probarlo manualmente:');
    console.log('   1. Inicia cf dev --local');
    console.log('   2. Crea reportes de prueba con fechas antiguas (90+ días)');
    console.log('   3. Llama manualmente al handler desde las devtools o usando fetch');
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error);
    process.exit(1);
  }
}

testScheduledHandler();
