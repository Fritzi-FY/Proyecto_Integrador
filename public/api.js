window.finditApi = async function (url, options = {}) {
    let response;
    try { response = await fetch(url, options); }
    catch { throw new Error('No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.'); }
    if (!(response.headers.get('content-type') || '').includes('application/json')) throw new Error('El servicio no está disponible. Inténtalo de nuevo más tarde.');
    let result;
    try { result = await response.json(); } catch { throw new Error('El servicio no está disponible. Inténtalo de nuevo más tarde.'); }
    if (!response.ok || result.status !== 'ok') { const error = new Error(result.error || 'No se pudo completar la operación.'); error.fieldErrors = result.field_errors || {}; error.status = response.status; throw error; }
    return result.data;
};
