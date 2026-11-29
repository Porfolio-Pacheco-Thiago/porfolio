import { useEffect, useRef } from 'react';
import { FiChevronRight, FiUser } from 'react-icons/fi';
import { useLang } from '../../context/lang-context';
import { socialsActivos } from '../../data/socials';
import { perfil } from '../../data/perfil';
import EnlaceSocial from '../ui/EnlaceSocial';
import './SideBar.css';

/**
 * Riel de contacto sobre el borde izquierdo. Se despliega hacia la derecha
 * mostrando la foto de perfil y el nombre de cada enlace.
 *
 * Es el único lugar donde viven estos enlaces: se los quitó al hero y al pie,
 * donde estaban repetidos.
 *
 * El estado de apertura vive en App porque el botón "Contactame" del hero
 * también lo abre.
 *
 * @remarks
 * - Es un segundo `<nav>` de la página, así que lleva su propio nombre
 *   accesible para que un lector de pantalla pueda distinguirlos.
 * - Lo que se despliega usa `grid-template-columns/rows` de `0fr` a `1fr`, que
 *   sí interpola —a diferencia de `width/height: auto`— y evita inventar
 *   medidas fijas que después no coincidan con el contenido.
 * - Es de escritorio y nada más: debajo de 900px `App` no lo monta. Ahí no hay margen
 *   lateral que ocupar, y la versión acostada que se probó —una barra fija abajo— se le
 *   montaba encima al final del documento, que es el único tramo que no se puede
 *   scrollear para sacárselo de encima, y no se podía cerrar. En ese ancho la foto y los
 *   enlaces viven al final del pie; ver `Footer.jsx`.
 *
 * @param {boolean} abierto
 * @param {(v: boolean) => void} onCambio
 */
export default function SideBar({ abierto, onCambio }) {
    const { t } = useLang();
    const primerEnlace = useRef(null);
    const desdeElRiel = useRef(false);

    // Si lo abrió el hero, el foco quedó a media pantalla de distancia: se lo
    // trae al riel. Si lo abrió su propio botón, no hay que moverle nada a
    // nadie —el botón está justo ahí—, de ahí la bandera.
    //
    // Solo ante un cambio, no al montar: el estado vive en App y sobrevive al riel, así
    // que si el contacto quedó abierto mientras la ventana era angosta, al ensancharla el
    // riel montaba ya abierto y le robaba el foco a lo que se estuviera usando.
    const montado = useRef(false);
    useEffect(() => {
        if (montado.current && abierto && !desdeElRiel.current) primerEnlace.current?.focus();
        montado.current = true;
        desdeElRiel.current = false;
    }, [abierto]);

    return (
        <nav className={`riel ${abierto ? 'is-abierto' : ''}`} aria-label={t('nav.contact')}>
            <div className="riel-caja" id="riel-contacto">
                {/* Solo se ve desplegado, así que plegado no lo anuncia nadie */}
                <div className="riel-perfil" aria-hidden={!abierto}>
                    <div className="riel-perfil-hueco">
                        <div className="riel-foto">
                            {perfil.foto
                                ? <img src={perfil.foto} alt={perfil.alt} />
                                : <FiUser size={30} aria-hidden="true" />}
                        </div>
                    </div>
                </div>

                <ul className="riel-lista">
                    {socialsActivos.map((social, i) => (
                        <li key={social.id}>
                            {/* `nombraPorAria` porque plegado el nombre está recortado y
                                no se ve: si el nombre accesible saliera del texto
                                visible, el enlace no tendría ninguno. */}
                            <EnlaceSocial
                                social={social}
                                className="riel-link"
                                nombraPorAria
                                ref={i === 0 ? primerEnlace : undefined}
                            >
                                <social.Icon size={18} aria-hidden="true" />
                                <span className="riel-nombre" aria-hidden="true">
                                    <span>{social.label}</span>
                                </span>
                            </EnlaceSocial>
                        </li>
                    ))}
                </ul>

                {/* Va al final, debajo de los enlaces. Sin `aria-controls`: está
                    dentro de la región que abre, y apuntarse a un ancestro no
                    le dice nada a nadie. */}
                <button
                    type="button"
                    className="riel-link riel-toggle"
                    onClick={() => { desdeElRiel.current = true; onCambio(!abierto); }}
                    aria-expanded={abierto}
                >
                    <FiChevronRight size={18} aria-hidden="true" />
                    <span className="riel-nombre">
                        <span>{abierto ? t('contact.close') : t('contact.cta')}</span>
                    </span>
                </button>
            </div>
        </nav>
    );
}
