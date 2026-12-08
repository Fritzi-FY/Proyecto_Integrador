const finditDemoImages = Object.freeze({
    'reportes/u1/iphone14-negro.jpg': 'celular.webp',
    'reportes/u2/smartphone-negro.jpg': 'celular.webp',
    'reportes/u2/mochila-samsonite.jpg': 'mochila.webp',
    'reportes/u3/mochila-negra.jpg': 'mochila.webp',
    'reportes/u2/auriculares-jbl.jpg': 'audifonos.webp',
    'reportes/u1/auriculares-azules.jpg': 'audifonos.webp',
});
document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.matches('.item-image, .admin-thumb, #detailImage')) return;
    const demo = finditDemoImages[image.dataset.imageKey];
    if (!image.dataset.fallbackApplied && demo) {
        image.dataset.fallbackApplied = 'demo';
        image.src = `/assets/images/demo/${demo}`;
        image.alt = `${image.alt || 'Objeto'} (imagen referencial)`;
        return;
    }
    if (image.dataset.fallbackApplied === 'placeholder') return;
    image.dataset.fallbackApplied = 'placeholder';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#edf3ef"/><path d="M155 112h90v70h-90zM175 112v-15h50v15" fill="none" stroke="#8aac9a" stroke-width="5" stroke-linejoin="round"/><circle cx="200" cy="145" r="9" fill="#8aac9a"/></svg>';
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}, true);
