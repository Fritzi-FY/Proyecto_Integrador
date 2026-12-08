let registering = false;
let widget = null;
let siteKey = '';
const $ = id => document.getElementById(id);
const fieldNames = { nombre: 'authName', correo: 'authEmail', password: 'authPassword', confirm_password: 'authConfirm', turnstile_token: 'authChallenge' };
$('authForm').noValidate = true;
for (const [field, id] of Object.entries(fieldNames)) {
    const input = $(id); const message = document.createElement('p'); message.id = `error-${field}`; message.className = 'field-error'; message.setAttribute('role', 'alert');
    (input.closest('.auth-field') || input).append(message);
    if (input.matches('input')) { input.setAttribute('aria-describedby', message.id); input.addEventListener('input', () => { message.textContent = ''; input.removeAttribute('aria-invalid'); }); }
}
const adminNote = document.createElement('p'); adminNote.className = 'admin-access-note'; adminNote.textContent = 'Acceso administrativo reservado: admin@findit.local'; $('authForm').after(adminNote);
function showFields(fields) {
    for (const [field, message] of Object.entries(fields)) {
        const input = $(fieldNames[field]); const target = $(`error-${field}`);
        if (target) target.textContent = message;
        if (input && input.matches('input')) input.setAttribute('aria-invalid', 'true');
    }
}
async function setupChallenge() {
    if (!siteKey) { try { siteKey = (await finditApi('/api/info')).turnstile_site_key; } catch { return; } }
    if (!window.turnstile) { setTimeout(setupChallenge, 150); return; }
    if (widget === null && siteKey) widget = turnstile.render('#turnstile-auth', { sitekey: siteKey, action: 'register', theme: 'light' });
}
$('authSwitch').addEventListener('click', () => {
    registering = !registering;
    $('nameField').hidden = !registering; $('confirmField').hidden = !registering; $('authChallenge').hidden = !registering;
    $('authName').required = registering; $('authConfirm').required = registering;
    $('authPassword').autocomplete = registering ? 'new-password' : 'current-password';
    $('authTitle').textContent = registering ? 'Crea tu cuenta' : 'Bienvenido de nuevo';
    $('authIntro').textContent = registering ? 'Únete a tu comunidad y sigue tus reportes.' : 'Inicia sesión para consultar tus reportes y solicitudes.';
    $('authSubmit').textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
    $('switchText').textContent = registering ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?';
    $('authSwitch').textContent = registering ? 'Iniciar sesión' : 'Crear cuenta'; $('authError').textContent = '';
    if (registering) setupChallenge();
});
$('togglePassword').addEventListener('click', () => { const field = $('authPassword'); field.type = field.type === 'password' ? 'text' : 'password'; $('togglePassword').textContent = field.type === 'password' ? 'Mostrar' : 'Ocultar'; });
$('authForm').addEventListener('submit', async event => {
    event.preventDefault(); $('authError').textContent = '';
    for (const field of Object.keys(fieldNames)) { const message = $(`error-${field}`); if (message) message.textContent = ''; const input = $(fieldNames[field]); if (input) input.removeAttribute('aria-invalid'); }
    const password = $('authPassword').value;
    const errors = {};
    if (!$('authEmail').validity.valid) errors.correo = 'Introduce un correo válido.';
    if (!password) errors.password = 'Introduce tu contraseña.';
    if (registering && $('authName').value.trim().length < 2) errors.nombre = 'Escribe al menos 2 caracteres.';
    if (registering && password.length < 12) errors.password = 'La contraseña debe tener al menos 12 caracteres.';
    if (registering && password !== $('authConfirm').value) errors.confirm_password = 'Las contraseñas no coinciden.';
    if (Object.keys(errors).length) { showFields(errors); return; }
    const body = { correo: $('authEmail').value.trim(), password };
    if (registering) { body.nombre = $('authName').value.trim(); body.confirm_password = $('authConfirm').value; body.turnstile_token = widget !== null && window.turnstile ? turnstile.getResponse(widget) : ''; if (!body.turnstile_token) { showFields({ turnstile_token: 'Completa la verificación de seguridad.' }); return; } }
    $('authSubmit').disabled = true;
    try {
        const user = await finditApi(registering ? '/api/auth/register' : '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (user.login_required) { $('authSwitch').click(); $('authError').textContent = 'Cuenta creada. Inicia sesión con tu correo y contraseña.'; return; }
        location.href = user.rol === 'ADMIN' ? '/admin.html' : '/cuenta.html';
    } catch (error) { showFields(error.fieldErrors || {}); if (!Object.keys(error.fieldErrors || {}).length) $('authError').textContent = error.message; if (registering && widget !== null) turnstile.reset(widget); }
    finally { $('authSubmit').disabled = false; }
});
