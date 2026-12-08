/**
 * Script para aplicar seed de desarrollo a través del endpoint /api/admin/seed
 */

const BASE_URL = 'http://localhost:8787';

async function applySeed() {
  try {
    console.log('Aplicando seed de desarrollo...');
    const response = await fetch(`${BASE_URL}/api/admin/seed`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Seed aplicado exitosamente:');
      console.log(JSON.stringify(data, null, 2));
    } else {
      console.error('❌ Error aplicando seed:');
      console.error(JSON.stringify(data, null, 2));
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error de conexión:', error);
    process.exit(1);
  }
}

applySeed();
