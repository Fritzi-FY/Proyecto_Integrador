window.finditNotice = function ({ title, message, kind = 'success', duration = 0, confirm = false }) {
    return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'notice-overlay';
        overlay.innerHTML = '<div class="notice-card" role="dialog" aria-modal="true" aria-labelledby="noticeTitle" aria-describedby="noticeMessage"><div class="notice-icon" aria-hidden="true"></div><h2 id="noticeTitle"></h2><p id="noticeMessage"></p><div class="notice-actions"></div><div class="notice-progress"><span></span></div></div>';
        overlay.querySelector('#noticeTitle').textContent = title;
        overlay.querySelector('#noticeMessage').textContent = message;
        overlay.querySelector('.notice-icon').textContent = kind === 'error' ? '!' : '✓';
        overlay.querySelector('.notice-icon').classList.add(kind);
        const actions = overlay.querySelector('.notice-actions');
        const finish = value => { overlay.remove(); resolve(value); };
        if (confirm) {
            const cancel = document.createElement('button'); cancel.className = 'btn-secondary'; cancel.textContent = 'Cancelar'; cancel.onclick = () => finish(false); actions.append(cancel);
        }
        if (!duration || confirm) {
            const ok = document.createElement('button'); ok.className = 'btn-primary'; ok.textContent = confirm ? 'Confirmar' : 'Cerrar'; ok.onclick = () => finish(true); actions.append(ok);
            setTimeout(() => ok.focus(), 0);
            overlay.querySelector('.notice-progress').hidden = true;
        } else {
            overlay.querySelector('.notice-progress span').style.animationDuration = `${duration}ms`;
            setTimeout(() => finish(true), duration);
        }
        overlay.addEventListener('keydown', event => { if (event.key === 'Escape' && !duration) finish(false); });
        document.body.append(overlay);
    });
};
