const reports = document.getElementById('myReports');
const claims = document.getElementById('myClaims');
function renderRows(target, items, empty, label) {
    target.replaceChildren();
    if (!items.length) { target.textContent = empty; return; }
    items.forEach(item => { const link = document.createElement('a'); link.className = 'account-row'; link.href = `/detalle.html?id=${item.reporte_id || item.id}`; const title = document.createElement('strong'); title.textContent = item.titulo; const status = document.createElement('span'); status.textContent = `${label} · ${item.estado.replace('_', ' ')}`; link.append(title, status); target.append(link); });
}
(async () => { try { const data = await finditApi('/api/auth/account'); document.getElementById('profile').textContent = `${data.usuario.nombre} · ${data.usuario.correo}`; renderRows(reports, data.reportes, 'Aún no tienes reportes.', 'Reporte'); renderRows(claims, data.reclamos, 'Aún no tienes solicitudes.', 'Solicitud'); } catch { location.href = '/login.html'; } })();
document.getElementById('logout').addEventListener('click', async () => { try { await finditApi('/api/auth/logout', { method: 'POST' }); location.href = '/'; } catch (error) { document.getElementById('accountError').textContent = error.message; } });
