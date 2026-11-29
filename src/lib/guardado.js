// `localStorage` puede lanzar en vez de devolver: Safari con las cookies bloqueadas, un
// iframe sin acceso al almacenamiento. Como el idioma y el tema se leen al montar, un
// `SecurityError` ahí dejaba la página en blanco. Sin almacenamiento, la preferencia
// simplemente no se recuerda.

/** @returns {string|null} */
export function leerGuardado(clave) {
    try {
        return localStorage.getItem(clave);
    } catch {
        return null;
    }
}

export function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, valor);
    } catch {
        // Sin almacenamiento no hay nada que hacer: la preferencia dura la visita.
    }
}
