import { useEffect, useRef, useState } from 'react';
import { useMenosMovimiento } from '../../hooks/useMenosMovimiento';

/**
 * Los videos de marca de un proyecto, turnándose en bucle: cada uno se repite
 * `VUELTAS` veces y recién ahí entra el siguiente.
 *
 * El conteo va por el evento `ended` y no por un `setTimeout` con la duración del
 * archivo. La diferencia importa: un temporizador se desincroniza en cuanto el video
 * arranca tarde —y arranca tarde, porque `preload` no garantiza nada— y a la tercera
 * vuelta ya va corriendo contra la imagen. El evento, en cambio, lo dispara el propio
 * reproductor cuando de verdad terminó.
 *
 * Por eso también va **sin** `loop`: con el atributo puesto el video vuelve a empezar
 * solo y `ended` no se dispara nunca.
 */
const VUELTAS = 3;

export default function LogoBucle({ videos, className, visible = true }) {
    const [actual, setActual] = useState(0);
    const vueltas = useRef(0);
    const ref = useRef(null);

    // Con movimiento reducido no hay bucle: se muestra el primero quieto.
    const quieto = useMenosMovimiento();
    const [enViewport, setEnViewport] = useState(false);
    const [cerca, setCerca] = useState(false);
    useEffect(() => {
        const nodo = ref.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(([entrada]) => setEnViewport(entrada.isIntersecting));
        observador.observe(nodo);
        return () => observador.disconnect();
    }, []);
    useEffect(() => {
        const nodo = ref.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(([entrada]) => setCerca(entrada.isIntersecting), { rootMargin: '600px 0px' });
        observador.observe(nodo);
        return () => observador.disconnect();
    }, []);
    const activo = visible && enViewport && !quieto;
    useEffect(() => {
        const video = ref.current;
        if (!video) return;
        if (activo) video.play().catch(() => {});
        else video.pause();
    }, [activo, actual]);

    function alTerminar() {
        vueltas.current += 1;
        if (vueltas.current < VUELTAS) {
            // Rebobinar y volver a arrancar en vez de remontar: es la misma pieza, y
            // remontarla la haría pedirse de nuevo al servidor.
            ref.current.currentTime = 0;
            ref.current.play().catch(() => {});
            return;
        }
        vueltas.current = 0;
        setActual(i => (i + 1) % videos.length);
    }

    return (
        <video
            // Al cambiar `src`, el elemento recarga el video por sí solo; el efecto
            // de arriba llama a `play()` cuando está activo.
            ref={ref}
            className={className}
            src={videos[quieto ? 0 : actual].src}
            // El cuadro que se ve mientras el video no esté reproduciendo: al arrancar,
            // con movimiento reducido, o si el navegador difiere el autoplay.
            poster={videos[quieto ? 0 : actual].poster}
            autoPlay={activo}
            muted
            playsInline
            // El póster cubre el hueco: traer el video entero recién cuando se acerca
            // evita descargar logos de tarjetas que siguen muy abajo en la página.
            preload={cerca ? 'auto' : 'none'}
            onEnded={activo ? alTerminar : undefined}
            // Es ornamento: lo que nombra a la tarjeta es su título, que está al lado.
            aria-hidden="true"
        />
    );
}
