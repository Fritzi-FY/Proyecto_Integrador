/**
 * FindIt - Panel Administrativo
 * Página: admin.html
 */

// Estado global
let currentPage = 1;
let currentFilters = {
    tipo: '',
    estado: ''
};
let currentReportId = null;

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    try { const session = await finditApi('/api/auth/session'); if (session.rol !== 'ADMIN') { location.href = '/login.html'; return; } }
    catch { location.href = '/login.html'; return; }
    document.body.classList.remove('admin-pending'); document.body.classList.add('admin-page');
    document.getElementById('sidebarLogout').addEventListener('click', async () => { await finditApi('/api/auth/logout', { method: 'POST' }); location.href = '/'; });
    document.getElementById('adminLoginForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = document.getElementById('adminAuthMessage');
        try {
            const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: document.getElementById('adminSecret').value }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'No se pudo iniciar sesión');
            document.getElementById('adminSecret').value = '';
            message.textContent = 'Sesión iniciada';
            await loadClaims();
        } catch (error) { message.textContent = error.message; }
    });
    document.getElementById('adminLogout').addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        document.getElementById('adminAuthMessage').textContent = 'Sesión cerrada';
        document.getElementById('claimsList').replaceChildren();
        document.getElementById('claimsMessage').textContent = 'Inicia sesión para gestionar las solicitudes.';
    });
    await loadAdminStats();
    await loadAllReports();
    setupEventListeners();
    await loadClaims();
});

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    let searchTimer;
    document.getElementById('adminSearch').addEventListener('input', event => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => { currentFilters.search = event.target.value.trim(); currentPage = 1; loadAllReports(); }, 250);
    });
    // Filtros
    document.getElementById('adminFilterTipo').addEventListener('change', (e) => {
        currentFilters.tipo = e.target.value;
        currentPage = 1;
        loadAllReports();
    });
    
    document.getElementById('adminFilterEstado').addEventListener('change', (e) => {
        currentFilters.estado = e.target.value;
        currentPage = 1;
        loadAllReports();
    });
    
    // Paginación
    document.getElementById('tablePrevPage').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadAllReports();
        }
    });
    
    document.getElementById('tableNextPage').addEventListener('click', () => {
        currentPage++;
        loadAllReports();
    });
    
    // Formulario de cambio de estado
    document.getElementById('statusForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await changeReportStatus();
    });
}

/**
 * Cargar estadísticas del admin
 */
async function loadAdminStats() {
    try {
        const data = { status: 'ok', data: await finditApi('/api/stats') };
        
        if (data.status === 'ok') {
            const stats = data.data;
            
            // Stats generales
            const grid = document.getElementById('adminStatsGrid');
            grid.innerHTML = `
                <div class="stat-card">
                    <div class="stat-value">${stats.total_reportes}</div>
                    <div class="stat-label">Total reportes</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value stat-lost">${stats.reportes_perdidos}</div>
                    <div class="stat-label">Perdidos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value stat-found">${stats.reportes_encontrados}</div>
                    <div class="stat-label">Encontrados</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value stat-recovered">${stats.reportes_resueltos}</div>
                    <div class="stat-label">Resueltos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.reportes_activos}</div>
                    <div class="stat-label">Activos</div>
                </div>
                <div class="stat-card"><div class="stat-value" id="pendingClaimsStat">—</div><div class="stat-label">Solicitudes pendientes</div></div>
            `;
            
            // Reportes por categoría
            const categoryGrid = document.getElementById('categoryStatsGrid');
            categoryGrid.innerHTML = stats.reportes_por_categoria.map(cat => `
                <div class="category-stat-card">
                    <div class="category-stat-header">
                        <span class="category-icon">${cat.categoria_icono}</span>
                        <span class="category-name">${cat.categoria_nombre}</span>
                    </div>
                    <div class="category-count">${cat.total}</div><div class="admin-bar"><span style="width:${stats.total_reportes ? Math.round(cat.total / stats.total_reportes * 100) : 0}%"></span></div>
                </div>
            `).join('');
            
            // Actividad reciente
            const activityGrid = document.getElementById('recentActivityGrid');
            activityGrid.innerHTML = stats.reportes_recientes.map(item => `
                <div class="activity-card">
                    <span class="activity-date">${new Date(item.fecha).toLocaleDateString('es-PE', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                    })}</span>
                    <span class="activity-count">${item.total} reportes</span>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

/**
 * Cargar todos los reportes (tabla)
 */
async function loadAllReports() {
    const loading = document.getElementById('reportsTableLoading');
    const error = document.getElementById('reportsTableError');
    const container = document.getElementById('reportsTableContainer');
    const tbody = document.getElementById('reportsTableBody');
    const pagination = document.getElementById('tablePagination');
    
    loading.style.display = 'block';
    error.style.display = 'none';
    container.style.display = 'none';
    
    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: 20
        });
        
        if (currentFilters.tipo) params.append('tipo', currentFilters.tipo);
        if (currentFilters.estado) params.append('estado', currentFilters.estado);
        if (currentFilters.search) params.append('search', currentFilters.search);
        
        const data = { status: 'ok', data: await finditApi(`/api/reports?${params}`) };
        
        loading.style.display = 'none';
        
        if (data.status === 'ok') {
            const { items, pagination: pag } = data.data;
            
            container.style.display = 'block';
            
            // Renderizar tabla
            tbody.innerHTML = items.map(item => {
                const fecha = new Date(item.fecha_objeto).toLocaleDateString('es-PE');
                
                return `
                    <tr>
                        <td><strong>#${item.id}</strong></td>
                        <td><span class="table-badge badge-${item.tipo.toLowerCase()}">${item.tipo}</span></td>
                        <td><div class="report-cell">${item.imagen_key ? `<img class="admin-thumb" data-image-key="${escapeHtml(item.imagen_key)}" src="/images/${encodeURI(item.imagen_key)}" alt="">` : '<span class="admin-thumb admin-thumb-empty">◇</span>'}<span>${escapeHtml(item.titulo)}</span></div></td>
                        <td>${escapeHtml(item.categoria_icono)} ${escapeHtml(item.categoria_nombre)}</td>
                        <td>${escapeHtml(item.lugar)}</td>
                        <td>${escapeHtml(item.usuario_nombre)}</td>
                        <td><span class="table-badge status-${item.estado.toLowerCase()}">${escapeHtml(item.estado.replace('_', ' '))}</span></td>
                        <td>${fecha}</td>
                        <td class="table-actions">
                            <button class="btn-icon" onclick="viewReport(${item.id})" title="Ver detalle">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path d="M8 3C4 3 1 8 1 8S4 13 8 13 15 8 15 8 12 3 8 3z" stroke="currentColor" stroke-width="1.5"/>
                                    <circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.5"/>
                                </svg>
                            </button>
                            <button class="btn-icon" onclick="openStatusModal(${item.id}, '${item.estado}')" title="Cambiar estado">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path d="M12 2L14 4L6 12L2 13L3 9L11 1z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
                                </svg>
                            </button>
                            <button class="btn-icon" onclick="editReport(${item.id})" title="Editar reporte" aria-label="Editar reporte">✎</button>
                        </td>
                    </tr>
                `;
            }).join('');
            
            // Paginación
            document.getElementById('tablePageInfo').textContent = 
                `Página ${pag.page} de ${Math.max(1, pag.totalPages)}`;
            document.getElementById('tablePrevPage').disabled = pag.page === 1;
            document.getElementById('tableNextPage').disabled = pag.page >= pag.totalPages;
        } else {
            throw new Error(data.error || 'Error desconocido');
        }
    } catch (err) {
        loading.style.display = 'none';
        error.style.display = 'block';
    }
}

async function editReport(id) {
    try {
        const data = await finditApi(`/api/reports/${id}`);
        const current = data.reporte;
        const title = prompt('Título del reporte', current.titulo);
        if (title === null || title.trim() === current.titulo) return;
        if (!await window.finditNotice({ title: 'Confirmar edición', message: '¿Guardar el nuevo título del reporte?', confirm: true })) return;
        await finditApi(`/api/reports/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ titulo: title.trim() }) });
        await loadAllReports(); await window.finditNotice({ title: 'Reporte actualizado', message: 'Los cambios se guardaron correctamente.', duration: 3000 });
    } catch (error) { await window.finditNotice({ title: 'No se pudo editar', message: error.message, kind: 'error' }); }
}

/**
 * Ver reporte
 */
function viewReport(id) {
    window.location.href = `/detalle.html?id=${id}`;
}

/**
 * Abrir modal de cambio de estado
 */
function openStatusModal(reportId, currentEstado) {
    currentReportId = reportId;
    
    const modal = document.getElementById('statusModal');
    const select = document.getElementById('newEstado');
    
    select.value = currentEstado;
    
    document.getElementById('statusError').style.display = 'none';
    document.getElementById('statusSuccess').style.display = 'none';
    
    modal.classList.add('active');
}

/**
 * Cerrar modal de cambio de estado
 */
function closeStatusModal() {
    const modal = document.getElementById('statusModal');
    modal.classList.remove('active');
    currentReportId = null;
}

/**
 * Cambiar estado del reporte
 */
async function changeReportStatus() {
    const errorDiv = document.getElementById('statusError');
    const successDiv = document.getElementById('statusSuccess');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    const newEstado = document.getElementById('newEstado').value;
    if (!await window.finditNotice({ title: 'Confirmar cambio de estado', message: `¿Cambiar el reporte #${currentReportId} a ${newEstado.replace('_', ' ')}?`, confirm: true })) return;
    
    try {
        await finditApi(`/api/reports/${currentReportId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ estado: newEstado })
        });
        
        const data = { status: 'ok' };
        
        if (data.status === 'ok') {
            closeStatusModal();
            await loadAllReports();
            await window.finditNotice({ title: 'Estado actualizado', message: 'El cambio se guardó correctamente.', duration: 3000 });
        } else {
            throw new Error(data.error || 'Error al actualizar el estado');
        }
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
    }
}

function escapeHtml(value) {
    const element = document.createElement('span'); element.textContent = String(value ?? ''); return element.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

async function loadClaims() {
    const message = document.getElementById('claimsMessage');
    const list = document.getElementById('claimsList');
    try {
        const response = await fetch('/api/admin/claims');
        if (response.status === 401) { message.textContent = 'Inicia sesión para gestionar las solicitudes.'; return; }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        const pending = document.getElementById('pendingClaimsStat');
        if (pending) pending.textContent = data.data.filter(item => item.estado === 'PENDIENTE').length;
        list.replaceChildren();
        message.textContent = data.data.length ? '' : 'No hay solicitudes de recuperación.';
        data.data.forEach(claim => {
            const card = document.createElement('article'); card.className = 'claim-card';
            card.innerHTML = `<div><strong>Solicitud #${claim.id}</strong><p>Reporte #${claim.reporte_id}: ${escapeHtml(claim.reporte_titulo)}</p><p class="claim-evidence">${escapeHtml(claim.evidencia || 'Sin detalles')}</p></div>`;
            const select = document.createElement('select'); select.className = 'form-select'; select.setAttribute('aria-label', `Estado de solicitud ${claim.id}`);
            for (const value of ['PENDIENTE', 'EN_REVISION', 'APROBADO', 'RECHAZADO']) { const option = document.createElement('option'); option.value = value; option.textContent = value.replace('_', ' '); select.append(option); }
            select.value = claim.estado;
            const button = document.createElement('button'); button.className = 'btn-secondary'; button.textContent = 'Actualizar';
            button.addEventListener('click', async () => {
                if (!await window.finditNotice({ title: 'Confirmar cambio', message: `¿Actualizar la solicitud #${claim.id}?`, confirm: true })) return;
                try {
                    const result = await fetch(`/api/admin/claims/${claim.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: select.value }) });
                    const payload = await result.json(); if (!result.ok) throw new Error(payload.error);
                    await loadClaims(); await window.finditNotice({ title: 'Solicitud actualizada', message: 'El cambio se guardó correctamente.', duration: 3000 });
                } catch (error) { await window.finditNotice({ title: 'No se pudo actualizar', message: error.message, kind: 'error' }); }
            });
            card.append(select, button); list.append(card);
        });
    } catch (error) { message.textContent = error.message || 'No se pudieron cargar las solicitudes.'; }
}
