const NIVELES = ['alta', 'media', 'baja'];

function bajar(nivel) {
    return NIVELES[Math.min(NIVELES.indexOf(nivel) + 1, 2)];
}

function estimarBase() {
    const nav = navigator;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches
        || nav.connection?.saveData
        || ['slow-2g', '2g'].includes(nav.connection?.effectiveType)
        || matchMedia('(update: slow)').matches) return 'baja';

    let nivel = 'alta';
    if ((nav.deviceMemory != null && nav.deviceMemory <= 2)
        || (nav.hardwareConcurrency != null && nav.hardwareConcurrency <= 4)) nivel = bajar(nivel);
    return nivel;
}

function guardar(nivel) {
    document.documentElement.dataset.calidad = nivel;
}

function medirRitmo() {
    const cuadros = [];
    const inicio = performance.now();
    const medir = (tiempo) => {
        cuadros.push(tiempo);
        if (tiempo - inicio < 1000) {
            requestAnimationFrame(medir);
            return;
        }
        const deltas = cuadros.slice(1).map((t, i) => t - cuadros[i]).filter(d => d > 0 && d < 100);
        if (deltas.length < 30) return;
        const ordenados = [...deltas].sort((a, b) => a - b);
        const estable = ordenados[Math.floor((ordenados.length - 1) * 0.2)];
        const mediana = ordenados[Math.floor(ordenados.length / 2)];
        if (mediana > Math.max(estable * 1.5, 22)) {
            guardar(bajar(document.documentElement.dataset.calidad || 'alta'));
        }
    };
    requestAnimationFrame(medir);
}

function esperarMomentoMedicion() {
    const raiz = document.documentElement;
    if (!raiz.hasAttribute('data-cargando')) {
        if ('requestIdleCallback' in window) requestIdleCallback(medirRitmo);
        else setTimeout(medirRitmo, 0);
        return;
    }
    const observador = new MutationObserver(() => {
        if (raiz.hasAttribute('data-cargando')) return;
        observador.disconnect();
        if ('requestIdleCallback' in window) requestIdleCallback(medirRitmo);
        else setTimeout(medirRitmo, 0);
    });
    observador.observe(raiz, { attributes: true, attributeFilter: ['data-cargando'] });
}

/** Decide el nivel inicial y mide el ritmo real después de que termina el loader. */
export function iniciarCalidad() {
    guardar(estimarBase());
    esperarMomentoMedicion();
}

export function nivelCalidad() {
    return document.documentElement.dataset.calidad || 'alta';
}
