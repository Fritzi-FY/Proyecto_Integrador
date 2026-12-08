/**
 * FindIt - Catálogo Principal
 * Página: index.html
 */

// Estado global
let currentPage = 1;
let currentFilters = {
    tipo: '',
    categoria_id: '',
    estado: '',
    search: ''
};
let categories = [];

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    document.querySelector('.hero-section').after(document.querySelector('.stats-section'));
    finditApi('/api/auth/session').then(session => { const link = document.getElementById('accountLink'); link.textContent = session.rol === 'ADMIN' ? 'Panel' : 'Mi cuenta'; link.href = session.rol === 'ADMIN' ? '/admin.html' : '/cuenta.html'; }).catch(() => {});
    await loadCategories();
    await loadStats();
    await loadItems();
    
    setupEventListeners();
});

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    // Búsqueda
    const searchInput = document.getElementById('searchInput');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            currentFilters.search = e.target.value;
            currentPage = 1;
            loadItems();
        }, 500);
    });
    
    // Filtros
    document.getElementById('filterTipo').addEventListener('change', (e) => {
        currentFilters.tipo = e.target.value;
        currentPage = 1;
        loadItems();
    });
    
    document.getElementById('filterCategoria').addEventListener('change', (e) => {
        currentFilters.categoria_id = e.target.value;
        currentPage = 1;
        loadItems();
    });
    
    document.getElementById('filterEstado').addEventListener('change', (e) => {
        currentFilters.estado = e.target.value;
        currentPage = 1;
        loadItems();
    });
    
    // Limpiar filtros
    document.getElementById('clearFilters').addEventListener('click', () => {
        currentFilters = { tipo: '', categoria_id: '', estado: '', search: '' };
        currentPage = 1;
        document.getElementById('searchInput').value = '';
        document.getElementById('filterTipo').value = '';
        document.getElementById('filterCategoria').value = '';
        document.getElementById('filterEstado').value = '';
        loadItems();
    });
    
    // Paginación
    document.getElementById('prevPage').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadItems();
        }
    });
    
    document.getElementById('nextPage').addEventListener('click', () => {
        currentPage++;
        loadItems();
    });
}

/**
 * Cargar categorías
 */
async function loadCategories() {
    try {
        const data = { status: 'ok', data: await finditApi('/api/categories') };
        
        if (data.status === 'ok') {
            categories = data.data;
            
            const select = document.getElementById('filterCategoria');
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = `${cat.icono} ${cat.nombre}`;
                select.appendChild(option);
                const button = document.createElement('button'); button.className = 'category-link'; button.type = 'button';
                const icon = document.createElement('span'); icon.textContent = cat.icono; const name = document.createElement('span'); name.textContent = cat.nombre; button.append(icon, name);
                button.addEventListener('click', () => { select.value = String(cat.id); select.dispatchEvent(new Event('change')); document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' }); });
                document.getElementById('categoryLinks').append(button);
            });
        }
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

/**
 * Cargar estadísticas
 */
async function loadStats() {
    try {
        const data = { status: 'ok', data: await finditApi('/api/stats') };
        
        if (data.status === 'ok') {
            const stats = data.data;
            const grid = document.getElementById('statsGrid');
            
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
                    <div class="stat-label">Recuperados</div>
                </div>
            `;
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
                grid.querySelectorAll('.stat-value').forEach(element => {
                    const target = Number(element.textContent); const start = performance.now();
                    const tick = now => { const progress = Math.min((now - start) / 700, 1); element.textContent = Math.round(target * progress); if (progress < 1) requestAnimationFrame(tick); };
                    requestAnimationFrame(tick);
                });
            }
        }
    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

/**
 * Cargar items con filtros
 */
async function loadItems() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const errorState = document.getElementById('errorState');
    const itemsGrid = document.getElementById('itemsGrid');
    const paginationContainer = document.getElementById('paginationContainer');
    
    // Mostrar loading
    loadingState.style.display = 'block';
    emptyState.style.display = 'none';
    errorState.style.display = 'none';
    itemsGrid.innerHTML = '';
    paginationContainer.style.display = 'none';
    
    try {
        // Construir query string
        const params = new URLSearchParams({
            page: currentPage,
            limit: 12
        });
        
        if (currentFilters.tipo) params.append('tipo', currentFilters.tipo);
        if (currentFilters.categoria_id) params.append('categoria_id', currentFilters.categoria_id);
        if (currentFilters.estado) params.append('estado', currentFilters.estado);
        if (currentFilters.search) params.append('search', currentFilters.search);
        
        const result = await finditApi(`/api/reports?${params}`);
        
        loadingState.style.display = 'none';
        
        {
            const { items, pagination } = result;
            document.getElementById('resultCount').textContent = `${pagination.total} resultados`;
            
            if (items.length === 0) {
                emptyState.style.display = 'block';
                return;
            }
            
            // Renderizar items
            itemsGrid.innerHTML = items.map(item => createItemCard(item)).join('');
            
            // Renderizar paginación
            if (pagination.totalPages > 1) {
                paginationContainer.style.display = 'flex';
                document.getElementById('pageInfo').textContent = 
                    `Página ${pagination.page} de ${pagination.totalPages}`;
                document.getElementById('prevPage').disabled = pagination.page === 1;
                document.getElementById('nextPage').disabled = pagination.page === pagination.totalPages;
            }
        }
    } catch (error) {
        loadingState.style.display = 'none';
        errorState.style.display = 'block';
        document.getElementById('errorMessage').textContent = error.message;
    }
}

/**
 * Determina la imagen para un reporte con cascada de prioridades
 */
function getReportImage(item) {
    const isDemo = false;
    
    // 1. Fotografía real en R2 (solo para registros no-demo)
    if (item.imagen_key) {
        return {
            src: `/images/${item.imagen_key}`,
            isDemo: false
        };
    }
    
    // 2. Imagen ilustrativa para demos
    if (isDemo) {
        const searchText = `${item.titulo} ${item.descripcion}`.toLowerCase();
        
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
    const icon = item.categoria_icono || '📦';
    const svg = `<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#f3f4f6"/><text x="200" y="150" font-size="80" text-anchor="middle" dominant-baseline="middle">${icon}</text></svg>`;
    return {
        src: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        isDemo: false
    };
}

/**
 * Crear tarjeta de item
 */
function escapeReportText(value) { const span = document.createElement('span'); span.textContent = String(value ?? ''); return span.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function createItemCard(item) {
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
    
    return `
        <a href="/detalle.html?id=${item.id}" class="item-card">
            <div class="item-image-wrapper">
                <img src="${escapeReportText(image.src)}" data-image-key="${escapeReportText(item.imagen_key || '')}" alt="${escapeReportText(item.titulo)}" class="item-image" loading="lazy">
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
                    <div>Estado: ${escapeReportText(item.estado.replace('_', ' '))}</div>
                </div>
            </div>
        </a>
    `;
}
