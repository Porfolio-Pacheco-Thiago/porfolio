import { useEffect, useMemo, useRef } from 'react';
import { alTerminarCarga } from '../../lib/carga';
import { generarGeometria, obtenerPiezas } from '../../lib/alambre';
import './WireFigure.css';

/**
 * Figura de alambre decorativa que gira lentamente en 3D.
 *
 * @param {object} props
 * @param {'sphere'|'cube'|'tetrahedron'|'pyramid'} [props.kind='sphere']
 * @param {string} [props.className]
 * @param {number} [props.size=800]      Lado o diámetro, en px.
 * @param {number} [props.line=3]        Grosor de línea, en px.
 * @param {number} [props.seconds=120]   Duración de una vuelta.
 * @param {number} [props.tiltX=18]      Inclinación hacia el observador. En la
 *                                       esfera es lo que abre los paralelos: a
 *                                       0° se ven de canto y parecen no estar.
 * @param {number} [props.tiltZ=-12]     Ladeo del eje.
 * @param {number} [props.meridians=10]  Solo esfera.
 * @param {number} [props.parallels=7]   Solo esfera.
 * @param {number} [props.detail=0]      Divisiones intermedias en cubo,
 *                                       pirámide y tetraedro. A tamaño chico
 *                                       conviene 0: se empasta.
 * @param {boolean} [props.autoSpin=true] Si gira sola al entrar en pantalla.
 *                                        En `false` no observa nada y el giro
 *                                        lo decide el CSS de quien la use.
 * @param {'3d'|'flat'} [props.spin='3d'] Cómo gira.
 *   - `3d`: rotación real en el espacio. El navegador re-rasteriza cada hijo en
 *     cada frame porque su tamaño proyectado cambia. Solo apto para tamaños
 *     chicos.
 *   - `flat`: la geometría 3D se proyecta una vez a un único `<svg>` plano
 *     (`lib/alambre.js`) y lo que rota es el contenedor, en 2D. Sin
 *     `preserve-3d` el subárbol se rasteriza una sola vez y el giro es pura
 *     composición. Obligatorio para las figuras grandes.
 *
 * @example
 * <WireFigure kind="cube" size={880} seconds={150} />
 * <WireFigure kind="sphere" size={18} meridians={6} parallels={5} autoSpin={false} />
 *
 * @remarks
 * En modo `3d` el conteo de elementos se mantiene bajo a propósito: con
 * `preserve-3d` el navegador re-rasteriza cada hijo en cada frame, porque su
 * tamaño proyectado cambia al girar. Por eso el cubo son 6 caras y no 12
 * aristas. Las piezas salen de `obtenerPiezas`, la misma fuente que usa la
 * proyección plana, así que los dos modos dibujan la misma figura.
 */
export default function WireFigure({
    kind = 'sphere', className, size = 800, line = 3, seconds = 120,
    tiltX = 18, tiltZ = -12, meridians = 10, parallels = 7, detail = 0,
    autoSpin = true, spin = '3d',
}) {
    const ref = useRef(null);
    // En `flat` las piezas sueltas no se pintan: las proyecta `generarGeometria`.
    const piezas = useMemo(
        () => (spin === 'flat' ? [] : obtenerPiezas({ kind, size, line, meridians, parallels, detail })),
        [spin, kind, size, line, meridians, parallels, detail],
    );
    const geometria = useMemo(() => spin === 'flat' ? generarGeometria({ kind, size, line, tiltX, tiltZ, meridians, parallels, detail }) : [], [spin, kind, size, line, tiltX, tiltZ, meridians, parallels, detail]);

    useEffect(() => {
        if (!autoSpin) return undefined;
        const elemento = ref.current;
        if (!elemento) return undefined;
        let observador = null;
        const cancelar = alTerminarCarga(() => {
            observador = new IntersectionObserver(([entrada]) => {
                elemento.toggleAttribute('data-visible', entrada.isIntersecting);
                if (entrada.isIntersecting) elemento.setAttribute('data-entered', '');
            }, { rootMargin: '5% 0px' });
            observador.observe(elemento);
        });
        return () => { cancelar(); observador?.disconnect(); };
    }, [autoSpin]);

    return (
        <div className={`wire wire-${kind} spin-${spin} ${className ?? ''}`} ref={ref} aria-hidden="true" style={{ '--wire-size': `${size}px`, '--wire-line': `${line}px` }}>
            <div className="wire-turn" style={{ '--wire-seconds': `${seconds}s` }}>
                {spin === 'flat' ? (
                    <svg className="wire-svg" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                        {geometria.map((pieza, indice) => <path key={indice} d={formatearContornos(pieza.contornos)} className={pieza.suave ? 'wire-suave' : undefined} fillRule="evenodd" />)}
                    </svg>
                ) : (
                    <div className="wire-tilt" style={{ '--tx': `${tiltX}deg`, '--tz': `${tiltZ}deg` }}>
                        <div className="wire-spin" style={{ '--wire-seconds': `${seconds}s` }}>
                            {piezas.map((pieza, indice) => <span key={indice} className={pieza.clase} style={pieza.estilo} />)}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function formatearContornos(contornos) {
    return contornos.map((puntos) => `M${puntos.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' L')} Z`).join(' ');
}
