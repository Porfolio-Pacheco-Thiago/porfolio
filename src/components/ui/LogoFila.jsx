import { useEffect, useRef, useState } from 'react';
import { useMenosMovimiento } from '../../hooks/useMenosMovimiento';
import './LogoFila.css';

/**
 * Los videos de marca de un proyecto, **los tres a la vez y en fila**, cada uno
 * repitiéndose por su cuenta.
 *
 * Es el hermano de `LogoBucle`, que los turna de a uno. La diferencia es el hueco:
 * el de la tarjeta cerrada es casi cuadrado y ahí solo entra una pieza, pero el de
 * la tarjeta abierta es una franja de más de 5:1 donde los tres entran cómodos, y
 * turnarlos ahí escondería dos tercios de la marca sin ganar nada.
 *
 * @remarks
 * - Van con `loop` y sin escuchar `ended`: acá no hay turnos que contar, así que no
 *   existe el motivo por el que `LogoBucle` tiene que prescindir del atributo.
 */
export default function LogoFila({ videos, className, visible = true }) {
    // Con movimiento reducido se muestran los tres quietos, en su portada.
    const quieto = useMenosMovimiento();
    const contenedor = useRef(null);
    const [enViewport, setEnViewport] = useState(false);
    const [cerca, setCerca] = useState(false);
    useEffect(() => {
        const nodo = contenedor.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(([entrada]) => setEnViewport(entrada.isIntersecting));
        observador.observe(nodo);
        return () => observador.disconnect();
    }, []);
    useEffect(() => {
        const nodo = contenedor.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(([entrada]) => setCerca(entrada.isIntersecting), { rootMargin: '600px 0px' });
        observador.observe(nodo);
        return () => observador.disconnect();
    }, []);
    const activo = visible && enViewport && !quieto;
    useEffect(() => {
        contenedor.current?.querySelectorAll('video').forEach(video => {
            if (activo) video.play().catch(() => {});
            else video.pause();
        });
    }, [activo]);

    return (
        // Es ornamento: lo que nombra a la tarjeta es su título, que está al lado.
        <div ref={contenedor} className={className} aria-hidden="true">
            {videos.map(({ src, poster }) => (
                <video
                    key={src}
                    className="logo-fila-pieza"
                    src={src}
                    // El cuadro que se ve mientras el video no reproduce: al arrancar,
                    // con movimiento reducido, o si el navegador difiere el autoplay.
                    poster={poster}
                    autoPlay={activo}
                    loop={activo}
                    muted
                    playsInline
                    // El póster tapa el hueco hasta acercarse; así no se descargan videos
                    // de franjas ocultas al cargar la página.
                    preload={cerca ? 'auto' : 'none'}
                />
            ))}
        </div>
    );
}
