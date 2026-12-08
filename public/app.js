/**
 * FindIt AI - Cliente Frontend
 */

// Verificar estado del sistema al cargar la página
document.addEventListener('DOMContentLoaded', async () => {
    await checkHealth();
});

/**
 * Verificar el estado del Worker mediante /api/health
 */
async function checkHealth() {
    const statusBox = document.getElementById('health-status');
    
    try {
        statusBox.className = 'status-box loading';
        statusBox.innerHTML = '<p>Verificando conexión con el servidor...</p>';

        const response = await fetch('/api/health');
        const data = await response.json();

        if (data.status === 'ok') {
            statusBox.className = 'status-box success';
            statusBox.innerHTML = `
                <h4>✅ Sistema en Funcionamiento</h4>
                <div class="status-detail">
                    <span class="status-label">Worker:</span>
                    <span class="status-badge operational">${data.worker}</span>
                </div>
                <div class="status-detail">
                    <span class="status-label">D1 (${data.d1.database}):</span>
                    <span class="status-badge ${data.d1.query === 'ok' ? 'operational' : 'error'}">${data.d1.query} (${data.d1.environment})</span>
                </div>
                <div class="status-detail">
                    <span class="status-label">Última verificación:</span>
                    <span class="status-value">${new Date(data.timestamp).toLocaleString('es-PE')}</span>
                </div>
            `;
        } else {
            statusBox.className = 'status-box error';
            statusBox.innerHTML = `
                <h4>⚠️ Sistema con Errores</h4>
                <div class="status-detail">
                    <span class="status-label">Worker:</span>
                    <span class="status-badge operational">${data.worker}</span>
                </div>
                <div class="status-detail">
                    <span class="status-label">D1 (${data.d1.database}):</span>
                    <span class="status-badge error">${data.d1.query}</span>
                </div>
                ${data.error ? `
                <div class="status-detail">
                    <span class="status-label">Error:</span>
                    <span class="status-value">${data.error}</span>
                </div>
                ` : ''}
            `;
        }
    } catch (error) {
        statusBox.className = 'status-box error';
        statusBox.innerHTML = `
            <h4>❌ Error de Conexión</h4>
            <p>No se pudo conectar con el servidor. Por favor, verifica que el Worker esté en ejecución.</p>
            <div class="status-detail">
                <span class="status-label">Error:</span>
                <span class="status-value">${error.message}</span>
            </div>
        `;
    }
}

/**
 * Recargar el estado del sistema
 */
function reloadHealth() {
    checkHealth();
}
