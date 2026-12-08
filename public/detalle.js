/**
 * FindIt - Detalle de Objeto
 * Página: detalle.html
 */

let currentReportId = null;
let currentReport = null;
let turnstileWidgetClaim = null;

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    // Obtener ID del query string
    const params = new URLSearchParams(window.location.search);
    currentReportId = params.get('id');
    
    if (!currentReportId) {
        showError('No se especificó un ID de reporte');
        return;
    }
    
    try {
        const info = await (await fetch('/api/info')).json();
        window.TURNSTILE_SITE_KEY = info.data?.turnstile_site_key;
    } catch (error) { console.error(error); }
    await loadReportDetail(currentReportId);
    setupClaimForm();
});

/**
 * Cargar detalle del reporte
 */
async function loadReportDetail(id) {
    const loading = document.getElementById('detailLoading');
    const error = document.getElementById('detailError');
    const content = document.getElementById('detailContent');
    
    try {
        const data = await finditApi(`/api/reports/${id}`);
        {
            currentReport = data.reporte;
            const suggestions = data.sugerencias || [];
            
            loading.style.display = 'none';
            content.style.display = 'block';
            
            renderReportDetail(currentReport);
            
            if (suggestions.length > 0) {
                renderSuggestions(suggestions);
            }
        }
    } catch (err) {
        loading.style.display = 'none';
        error.style.display = 'block';
        document.getElementById('detailErrorMessage').textContent = err.message;
    }
}

/**
 * Determina la imagen para un reporte
 */
function getReportImage(report) {
    const isDemo = false;
    
    // 1. Fotografía real en R2 (solo para registros no-demo)
    if (report.imagen_key) {
        return {
            src: `/images/${report.imagen_key}`,
            isDemo: false
        };
    }
    
    // 2. Imagen ilustrativa para demos
    if (isDemo) {
        const searchText = `${report.titulo} ${report.descripcion}`.toLowerCase();
        
        if (searchText.includes('iphone') || searchText.includes('smartphone')) {
            return { src: '/assets/images/demo/celular.webp', isDemo: true };
        }
        if (searchText.includes('dni') || searchText.includes('documento')) {
            return { src: '/assets/images/demo/credencial.webp', isDemo: true };
        }
        if (searchText.includes('llave') || searchText.includes('llavero')) {
            return { src: '/assets/images/demo/llaves.webp', isDemo: true };
        }
        if (searchText.includes('mochila')) {
            return { src: '/assets/images/demo/mochila.webp', isDemo: true };
        }
        if (searchText.includes('reloj')) {
            return { src: '/assets/images/demo/reloj.webp', isDemo: true };
        }
        if (searchText.includes('auricular') || searchText.includes('jbl')) {
            return { src: '/assets/images/demo/audifonos.webp', isDemo: true };
        }
        if (searchText.includes('billetera')) {
            return { src: '/assets/images/demo/billetera.webp', isDemo: true };
        }
        if (searchText.includes('cuaderno')) {
            return { src: '/assets/images/demo/cuaderno.webp', isDemo: true };
        }
        if (searchText.includes('lentes') || searchText.includes('gafas')) {
            return { src: '/assets/images/demo/lentes.webp', isDemo: true };
        }
    }
    
    // 3. Placeholder neutro con icono de categoría
    const icon = report.categoria_icono || '📦';
    const svg = `<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f4f6"/><text x="200" y="150" font-size="80" text-anchor="middle" dominant-baseline="middle">${icon}</text></svg>`;
    return {
        src: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        isDemo: false
    };
}

/**
 * Renderizar detalle del reporte
 */
function renderReportDetail(report) {
    // Breadcrumb
    document.getElementById('breadcrumbTitle').textContent = report.titulo;
    
    // Imagen con cascada de prioridades
    const image = getReportImage(report);
    const imageElement = document.getElementById('detailImage');
    imageElement.dataset.imageKey = report.imagen_key || '';
    imageElement.src = image.src;
    imageElement.alt = report.titulo;
    
    // Agregar etiqueta "Imagen referencial" si es demo
    const imageWrapper = imageElement.parentElement;
    const existingLabel = imageWrapper.querySelector('.demo-label');
    if (existingLabel) existingLabel.remove();
    
    if (image.isDemo) {
        const label = document.createElement('span');
        label.className = 'demo-label';
        label.textContent = 'Imagen referencial';
        imageWrapper.appendChild(label);
    }
    
    // Badge y categoría
    const badge = document.getElementById('detailBadge');
    badge.className = `badge badge-${report.tipo.toLowerCase()}`;
    badge.textContent = report.tipo;
    
    document.getElementById('detailCategory').textContent = 
        `${report.categoria_icono} ${report.categoria_nombre}`;
    
    // Título
    document.getElementById('detailTitle').textContent = report.titulo;
    
    // Meta - Corregir fecha sin desplazamiento de zona horaria
    const fechaParts = report.fecha_objeto.split('T')[0].split('-');
    const fecha = new Date(Number(fechaParts[0]), Number(fechaParts[1]) - 1, Number(fechaParts[2]))
        .toLocaleDateString('es-PE', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    document.getElementById('detailFecha').textContent = fecha;
    document.getElementById('detailLugar').textContent = report.lugar;
    
    if (report.color) {
        document.getElementById('detailColorContainer').style.display = 'flex';
        document.getElementById('detailColor').textContent = report.color;
    }
    
    document.getElementById('detailUsuario').textContent = report.usuario_nombre;
    document.getElementById('detailEstado').textContent = report.estado;
    
    // Descripción
    document.getElementById('detailDescripcion').textContent = report.descripcion;
    
    // Botón de reclamo (solo para objetos ENCONTRADOS)
    if (report.tipo === 'ENCONTRADO') {
        document.getElementById('claimSection').style.display = 'block';
    }
}

/**
 * Renderizar sugerencias
 */
function escapeReportText(value) { const span = document.createElement('span'); span.textContent = String(value ?? ''); return span.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function renderSuggestions(suggestions) {
    const section = document.getElementById('suggestionsSection');
    const grid = document.getElementById('suggestionsGrid');
    
    section.style.display = 'block';
    
    grid.innerHTML = suggestions.map(item => {
        // Corregir fecha sin desplazamiento de zona horaria
        const fechaParts = item.fecha_objeto.split('T')[0].split('-');
        const fecha = new Date(Number(fechaParts[0]), Number(fechaParts[1]) - 1, Number(fechaParts[2]))
            .toLocaleDateString('es-PE', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        
        const image = getReportImage(item);
        const demoLabel = image.isDemo ? '<span class="demo-label">Imagen referencial</span>' : '';
        const motivos = item.motivos ? item.motivos.join(' • ') : '';
        
        return `
            <a href="/detalle.html?id=${item.id}" class="item-card">
                <div class="item-image-wrapper">
                    <img src="${escapeReportText(image.src)}" alt="${escapeReportText(item.titulo)}" class="item-image" loading="lazy">
                    ${demoLabel}
                </div>
                <div class="item-content">
                    <div class="item-header">
                        <span class="badge badge-${item.tipo.toLowerCase()}">${item.tipo}</span>
                        <span class="item-category">${escapeReportText(item.categoria_icono)} ${escapeReportText(item.categoria_nombre)}</span>
                    </div>
                    <h3 class="item-title">${escapeReportText(item.titulo)}</h3>
                    <p class="item-description">${escapeReportText(item.descripcion)}</p>
                    <div class="item-meta">
                        <div>📍 ${escapeReportText(item.lugar)}</div>
                        <div>📅 ${fecha}</div>
                        ${item.score ? `<div>🎯 Similitud: ${item.score}%</div>` : ''}
                        ${motivos ? `<div style="font-size: 11px; color: var(--on-surface-variant);">${motivos}</div>` : ''}
                    </div>
                </div>
            </a>
        `;
    }).join('');
}

/**
 * Configurar formulario de reclamo
 */
function setupClaimForm() {
    const claimButton = document.getElementById('claimButton');
    const claimModal = document.getElementById('claimModal');
    const claimForm = document.getElementById('claimForm');
    
    if (claimButton) {
        claimButton.addEventListener('click', () => {
            openClaimModal();
        });
    }
    
    claimForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitClaim();
    });
}

/**
 * Abrir modal de reclamo
 */
function openClaimModal() {
    const modal = document.getElementById('claimModal');
    modal.classList.add('active');
    
    // Limpiar formulario
    document.getElementById('claimEvidence').value = '';
    document.getElementById('claimReason').value = '';
    document.getElementById('claimContact').value = '';
    document.getElementById('claimError').style.display = 'none';
    document.getElementById('claimSuccess').style.display = 'none';
    
    // Inicializar Turnstile si no está ya inicializado
    if (!turnstileWidgetClaim) {
        initTurnstileClaim();
    }
}

/**
 * Inicializar Turnstile para reclamos
 */
function initTurnstileClaim() {
    const siteKey = window.TURNSTILE_SITE_KEY;
    
    if (!siteKey) {
        console.error('Turnstile site key no disponible');
        return;
    }
    
    if (window.turnstile) {
        turnstileWidgetClaim = window.turnstile.render('#turnstile-container-claim', {
            sitekey: siteKey,
            action: 'create_claim',
            theme: 'light',
        });
    } else {
        setTimeout(initTurnstileClaim, 100);
    }
}

/**
 * Cerrar modal de reclamo
 */
function closeClaimModal() {
    const modal = document.getElementById('claimModal');
    modal.classList.remove('active');
}

/**
 * Enviar reclamo
 */
async function submitClaim() {
    const errorDiv = document.getElementById('claimError');
    const successDiv = document.getElementById('claimSuccess');
    const submit = document.querySelector('#claimForm button[type="submit"]');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    // Obtener token de Turnstile
    const turnstileToken = window.turnstile ? window.turnstile.getResponse(turnstileWidgetClaim) : null;
    
    const evidence = `Motivo: ${document.getElementById('claimReason').value}\nCaracterísticas: ${document.getElementById('claimEvidence').value}\nContacto: ${document.getElementById('claimContact').value}`;
    
    if (!turnstileToken) { errorDiv.textContent = 'Completa la verificación de seguridad.'; errorDiv.style.display = 'block'; return; }
    submit.disabled = true;
    try {
        const body = {
            reporte_id: parseInt(currentReportId),
            turnstile_token: turnstileToken
        };
        
        if (evidence) {
            body.evidencia_privada = evidence;
        }
        
        await finditApi('/api/claims', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        
        {
            successDiv.textContent = '✅ Solicitud de recuperación enviada exitosamente';
            successDiv.style.display = 'block';
            
            setTimeout(() => {
                closeClaimModal();
            }, 2000);
        }
    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
        
        // Resetear Turnstile en caso de error
        if (window.turnstile && turnstileWidgetClaim !== null) {
            window.turnstile.reset(turnstileWidgetClaim);
        }
    } finally { submit.disabled = false; }
}

/**
 * Mostrar error
 */
function showError(message) {
    document.getElementById('detailLoading').style.display = 'none';
    document.getElementById('detailError').style.display = 'block';
    document.getElementById('detailErrorMessage').textContent = message;
}
