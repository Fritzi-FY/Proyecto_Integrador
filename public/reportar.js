/**
 * FindIt - Formulario de Reporte
 * Página: reportar.html
 */

let categories = [];
let turnstileWidget = null;
let selectedImage = null;
let turnsiteSiteKey = null;
let isLocalhost = false;

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    
    await loadConfig();
    await loadCategories();
    setupForm();
    setupImageUpload();
    setDefaultDate();
    initTurnstile();
});

/**
 * Cargar configuración pública
 */
async function loadConfig() {
    try {
        const response = await fetch('/api/info');
        const data = await response.json();
        if (data.status === 'ok' && data.data.turnstile_site_key) {
            turnsiteSiteKey = data.data.turnstile_site_key;
        }
    } catch (error) {
        console.error('Error al cargar configuración:', error);
    }
}

/**
 * Inicializar Turnstile
 */
function initTurnstile() {
    const siteKey = turnsiteSiteKey || window.TURNSTILE_SITE_KEY;

    if (!siteKey) {
        console.error('Turnstile site key no disponible');
        return;
    }

    if (window.turnstile) {
        turnstileWidget = window.turnstile.render('#turnstile-container', {
            sitekey: siteKey,
            action: 'create_report',
            theme: 'light',
        });
    } else {
        // Si el script no ha cargado, esperar
        setTimeout(initTurnstile, 100);
    }
}

/**
 * Cargar categorías
 */
async function loadCategories() {
    try {
        const response = await fetch('/api/categories');
        const data = await response.json();
        
        if (data.status === 'ok') {
            categories = data.data;
            
            const select = document.getElementById('categoria_id');
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = `${cat.icono} ${cat.nombre}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

/**
 * Configurar carga de imagen
 */
function setupImageUpload() {
    const fileInput = document.getElementById('imagen');
    const uploadArea = document.getElementById('imageUploadArea');
    const preview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const removeBtn = document.getElementById('removeImage');

    // Click en área de carga
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    // Drag & drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleImageSelection(files[0]);
        }
    });

    // Selección de archivo
    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files.length > 0) {
            handleImageSelection(files[0]);
        }
    });

    // Eliminar imagen
    removeBtn.addEventListener('click', () => {
        selectedImage = null;
        fileInput.value = '';
        preview.style.display = 'none';
        uploadArea.style.display = 'flex';
    });
}

/**
 * Manejar selección de imagen
 */
function handleImageSelection(file) {
    const uploadArea = document.getElementById('imageUploadArea');
    const preview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const errorDiv = document.getElementById('formError');

    // Validar tipo
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        errorDiv.textContent = '❌ Solo se permiten imágenes JPEG, PNG o WebP';
        errorDiv.style.display = 'block';
        return;
    }

    // Validar tamaño (2 MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
        errorDiv.textContent = '❌ La imagen no debe superar 2 MB';
        errorDiv.style.display = 'block';
        return;
    }

    // Ocultar error
    errorDiv.style.display = 'none';

    // Guardar archivo
    selectedImage = file;

    // Mostrar vista previa
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImg.src = e.target.result;
        uploadArea.style.display = 'none';
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

/**
 * Configurar formulario
 */
function setupForm() {
    const form = document.getElementById('reportForm');
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitReportV2();
    });
}

async function submitReportV2() {
    const form = document.getElementById('reportForm');
    const button = form.querySelector('button[type="submit"]');
    const token = window.turnstile && turnstileWidget !== null ? window.turnstile.getResponse(turnstileWidget) : '';
    if (!token) {
        await window.finditNotice({ title: 'Verificación pendiente', message: 'Completa la verificación de seguridad para publicar.', kind: 'error' });
        return;
    }
    const values = new FormData(form);
    const data = {
        tipo: values.get('tipo'), categoria_id: Number(values.get('categoria_id')),
        titulo: String(values.get('titulo')).trim(), descripcion: String(values.get('descripcion')).trim(),
        lugar: String(values.get('lugar')).trim(), fecha_objeto: values.get('fecha_objeto'), turnstile_token: token
    };
    const color = String(values.get('color') || '').trim();
    if (color) data.color = color;
    const body = new FormData();
    body.append('data', JSON.stringify(data));
    if (selectedImage) body.append('image', selectedImage);
    button.disabled = true;
    try {
        await window.finditApi('/api/reports', { method: 'POST', body });
        await window.finditNotice({ title: '¡Reporte publicado!', message: 'Tu objeto ya está disponible en la comunidad FindIt.', kind: 'success', duration: 3000 });
        window.location.href = '/index.html';
    } catch (error) {
        if (window.turnstile && turnstileWidget !== null) window.turnstile.reset(turnstileWidget);
        await window.finditNotice({ title: 'No se pudo publicar', message: error.message || 'Inténtalo nuevamente.', kind: 'error' });
        button.disabled = false;
    }
}

/**
 * Establecer fecha por defecto (hoy)
 */
function setDefaultDate() {
    const dateInput = document.getElementById('fecha_objeto');
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
    dateInput.max = today; // No permitir fechas futuras
}

/**
 * Enviar reporte
 */
async function submitReport() {
    const form = document.getElementById('reportForm');
    const errorDiv = document.getElementById('formError');
    const successDiv = document.getElementById('formSuccess');
    const uploadProgress = document.getElementById('imageUploadProgress');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    // Obtener token de Turnstile
    const turnstileToken = window.turnstile ? window.turnstile.getResponse(turnstileWidget) : null;
    
    if (!turnstileToken) {
        errorDiv.textContent = '❌ Por favor completa la verificación de seguridad';
        errorDiv.style.display = 'block';
        return;
    }
    
    // Obtener datos del formulario
    const formData = new FormData(form);
    
    let imagenKey = null;
    
    // Si hay imagen seleccionada, subirla primero
    if (selectedImage) {
        uploadProgress.style.display = 'flex';
        
        try {
            const uploadFormData = new FormData();
            uploadFormData.append('image', selectedImage);
            
            const uploadResponse = await fetch('/api/images/upload', {
                method: 'POST',
                body: uploadFormData
            });
            
            const uploadData = await uploadResponse.json();
            
            if (uploadData.status !== 'ok') {
                throw new Error(uploadData.error || 'Error al subir la imagen');
            }
            
            imagenKey = uploadData.data.key;
        } catch (error) {
            uploadProgress.style.display = 'none';
            errorDiv.textContent = `❌ ${error.message}`;
            errorDiv.style.display = 'block';
            
            // Resetear Turnstile
            if (window.turnstile && turnstileWidget !== null) {
                window.turnstile.reset(turnstileWidget);
            }
            return;
        } finally {
            uploadProgress.style.display = 'none';
        }
    }
    
    const body = {
        tipo: formData.get('tipo'),
        categoria_id: parseInt(formData.get('categoria_id')),
        titulo: formData.get('titulo').trim(),
        descripcion: formData.get('descripcion').trim(),
        lugar: formData.get('lugar').trim(),
        fecha_objeto: formData.get('fecha_objeto'),
        turnstile_token: turnstileToken
    };
    
    // Usuario ID: solo en localhost
    if (isLocalhost) {
        const usuarioIdValue = formData.get('usuario_id');
        if (usuarioIdValue) {
            body.usuario_id = parseInt(usuarioIdValue);
        }
    }
    // En remoto, el backend usará el usuario demo (id: 1) automáticamente
    
    // Campos opcionales
    const color = formData.get('color')?.trim();
    if (color) {
        body.color = color;
    }
    
    if (imagenKey) {
        body.imagen_key = imagenKey;
    }
    
    try {
        const response = await fetch('/api/reports', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        
        const data = await response.json();
        
        if (data.status === 'ok') {
            successDiv.innerHTML = `
                ✅ Reporte creado exitosamente
                <br>
                <a href="/detalle.html?id=${data.data.id}" style="color: var(--emerald-brand); text-decoration: underline;">
                    Ver reporte
                </a>
            `;
            successDiv.style.display = 'block';
            
            // Limpiar formulario
            form.reset();
            setDefaultDate();
            selectedImage = null;
            document.getElementById('imagePreview').style.display = 'none';
            document.getElementById('imageUploadArea').style.display = 'flex';
            
            // Resetear Turnstile
            if (window.turnstile && turnstileWidget !== null) {
                window.turnstile.reset(turnstileWidget);
            }
            
            // Scroll al mensaje
            successDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            throw new Error(data.error || 'Error al crear el reporte');
        }
    } catch (error) {
        errorDiv.textContent = `❌ ${error.message}`;
        errorDiv.style.display = 'block';
        errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Resetear Turnstile en caso de error
        if (window.turnstile && turnstileWidget !== null) {
            window.turnstile.reset(turnstileWidget);
        }
    }
}
