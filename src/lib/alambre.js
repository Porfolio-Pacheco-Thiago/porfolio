// Geometría compartida por el render 3D y la proyección SVG plana.
const grados = (valor) => `${valor.toFixed(2)}deg`;

export function obtenerPiezas({ kind, line, meridians = 10, parallels = 7, detail = 0 }) {
    if (kind === 'sphere') {
        const piezas = [];
        for (let i = 0; i < meridians; i += 1) {
            piezas.push({ clase: 'wire-ring wire-meridian', estilo: { '--rot': grados((i * 180) / meridians) }, forma: 'circulo' });
        }
        for (let k = 0; k < parallels; k += 1) {
            const latitud = (Math.PI / 2) * ((2 * k) / (parallels - 1) - 1) * 0.84;
            piezas.push({ clase: 'wire-ring wire-parallel', estilo: { '--scale': Math.cos(latitud), '--lift': -Math.sin(latitud) }, forma: 'circulo', suave: true, grosor: line * 0.8 });
        }
        return piezas;
    }
    if (kind === 'cube') {
        const piezas = [];
        const ejes = ['rotateY(0deg)', 'rotateY(90deg)', 'rotateX(90deg)'];
        ejes.forEach((eje) => {
            [0.38, -0.38, ...Array.from({ length: detail }, (_, i) => 0.38 * ((2 * (i + 1)) / (detail + 1) - 1))].forEach((z, i) => {
                piezas.push({ clase: `wire-face${i > 1 ? ' wire-inner' : ''}`, estilo: { '--face': eje, '--z': z }, forma: 'rectangulo', suave: i > 1 });
            });
        });
        return piezas;
    }
    if (kind === 'tetrahedron') {
        const radio = 0.52;
        const yBase = 0.26;
        const cima = [0, -0.42, 0];
        const base = [90, 210, 330].map((angulo) => [radio * Math.cos(angulo * Math.PI / 180), yBase, radio * Math.sin(angulo * Math.PI / 180)]);
        const piezas = [];
        const agregarBarra = (inicio, fin, suave = false) => {
            const vector = fin.map((valor, indice) => valor - inicio[indice]);
            const largo = Math.hypot(...vector);
            piezas.push({ clase: `wire-bar${suave ? ' wire-rib' : ''}`, forma: 'barra', suave, estilo: { '--px': inicio[0], '--py': inicio[1], '--pz': inicio[2], '--len': largo, '--ry': grados(Math.atan2(-vector[2], vector[0]) * 180 / Math.PI), '--rz': grados(Math.atan2(vector[1], Math.hypot(vector[0], vector[2])) * 180 / Math.PI) } });
        };
        base.forEach((punto, i) => agregarBarra(punto, base[(i + 1) % 3]));
        base.forEach((punto) => agregarBarra(cima, punto));
        for (let k = 1; k <= detail; k += 1) {
            const t = k / (detail + 1);
            const corte = base.map((punto) => punto.map((valor, eje) => valor + (cima[eje] - valor) * t));
            corte.forEach((punto, i) => agregarBarra(punto, corte[(i + 1) % 3]));
        }
        const divisiones = detail > 0 ? Math.max(1, detail - 1) : 0;
        base.forEach((punto, i) => {
            const otro = base[(i + 1) % 3];
            for (let j = 1; j <= divisiones; j += 1) {
                const t = j / (divisiones + 1);
                agregarBarra(punto.map((valor, eje) => valor + (otro[eje] - valor) * t), cima, true);
            }
        });
        return piezas;
    }
    if (kind === 'pyramid') {
        const esquinas = [[0.62, 0.62], [0.62, -0.62], [-0.62, -0.62], [-0.62, 0.62]];
        const piezas = [{ clase: 'wire-base', forma: 'rectangulo' }];
        for (let i = 0; i < detail; i += 1) {
            const t = (i + 1) / (detail + 1);
            piezas.push({ clase: 'wire-slice', forma: 'rectangulo', suave: true, grosor: line * 0.8, estilo: { '--scale': 1 - t, '--lift': 0.36 - t * 0.72 } });
        }
        esquinas.forEach(([x, z], i) => {
            const [x2, z2] = esquinas[(i + 1) % 4];
            if (detail > 0) piezas.push(crearAristaPiramide(-(x + x2) / 4, -(z + z2) / 4, 0.72, true));
            piezas.push(crearAristaPiramide(x / 2, z / 2, 0.72, false));
        });
        return piezas;
    }
    return [];
}

function crearAristaPiramide(x, z, alto, suave) {
    const largo = Math.hypot(x * 2, alto, z * 2);
    return { clase: `wire-edge${suave ? ' wire-rib' : ''}`, forma: 'barra', suave, estilo: { '--len': largo, '--ry': grados(Math.atan2(-z * 2, x * 2) * 180 / Math.PI), '--rz': grados(Math.atan2(alto, Math.hypot(x * 2, z * 2)) * 180 / Math.PI), '--up': -alto / 2 } };
}

// Aplica primero el transform propio de la pieza y luego la inclinación común,
// reproduciendo las listas CSS con matrices DOMMatrix.
export function generarGeometria({ kind, size, line = 3, tiltX = 18, tiltZ = -12, meridians = 10, parallels = 7, detail = 0 }) {
    const piezas = obtenerPiezas({ kind, size, line, meridians, parallels, detail });
    const centro = size / 2;
    const inclinacion = new DOMMatrix().translate(centro, centro, 0)
        .rotateAxisAngle(1, 0, 0, tiltX).rotateAxisAngle(0, 0, 1, tiltZ)
        .translate(-centro, -centro, 0);
    return piezas.map((pieza) => {
        const matriz = inclinacion.multiply(matrizPieza(pieza, size));
        const contornos = contornosDePieza(pieza, size, line).map((contorno) => contorno.map((punto) => {
            const proyectado = matriz.transformPoint(new DOMPoint(...punto));
            return [proyectado.x, proyectado.y];
        }));
        return { clase: pieza.clase, contornos, puntos: contornos.flat(), suave: pieza.suave };
    });
}

function matrizPieza(pieza, size) {
    const { estilo = {}, forma } = pieza;
    let matriz = new DOMMatrix();
    let cx = size / 2;
    let cy = size / 2;
    if (forma === 'circulo') {
        if (pieza.clase.includes('wire-meridian')) {
            matriz = matriz.translate(cx, cy, 0).rotateAxisAngle(0, 1, 0, parseFloat(estilo['--rot']) || 0).translate(-cx, -cy, 0);
        } else {
            matriz = matriz.translate(cx, cy, 0).translate(0, (parseFloat(estilo['--lift']) || 0) * size / 2, 0)
                .rotateAxisAngle(1, 0, 0, 90).scale(parseFloat(estilo['--scale']) || 1).translate(-cx, -cy, 0);
        }
    } else if (pieza.clase.includes('wire-face')) {
        const giro = estilo['--face'];
        matriz = giro.includes('rotateY') ? matriz.rotateAxisAngle(0, 1, 0, parseFloat(giro.match(/\(([-\d.]+)/)[1])) : matriz.rotateAxisAngle(1, 0, 0, parseFloat(giro.match(/\(([-\d.]+)/)[1]));
        matriz = matriz.translate(0, 0, size * (estilo['--z'] ?? 0.38));
        cx = size / 2; cy = size / 2;
        matriz = new DOMMatrix().translate(cx, cy, 0).multiply(matriz).translate(-cx, -cy, 0);
    } else if (pieza.clase === 'wire-base' || pieza.clase === 'wire-slice') {
        const scale = forma === 'rectangulo' && pieza.clase === 'wire-slice' ? parseFloat(estilo['--scale']) : 1;
        matriz = matriz.translate(0, pieza.clase === 'wire-base' ? size * 0.36 : size * estilo['--lift'], 0).rotateAxisAngle(1, 0, 0, 90);
        if (pieza.clase === 'wire-slice') matriz = matriz.scale(scale);
        matriz = new DOMMatrix().translate(cx, cy, 0).multiply(matriz).translate(-cx, -cy, 0);
    } else if (forma === 'barra') {
        matriz = matriz.translate(cx, cy, 0);
        if (pieza.clase.includes('wire-edge')) matriz = matriz.translate(0, size * (parseFloat(estilo['--up']) || 0) / 2, 0);
        else matriz = matriz.translate(size * (parseFloat(estilo['--px']) || 0), size * (parseFloat(estilo['--py']) || 0), size * (parseFloat(estilo['--pz']) || 0));
        matriz = matriz.rotateAxisAngle(0, 1, 0, parseFloat(estilo['--ry']) || 0).rotateAxisAngle(0, 0, 1, parseFloat(estilo['--rz']) || 0);
    }
    return matriz;
}

function contornosDePieza(pieza, size, line) {
    if (pieza.forma === 'circulo') {
        const radio = size / 2;
        const grosor = pieza.grosor ?? line;
        return [radio, Math.max(0, radio - grosor)].map((r) => Array.from({ length: 72 }, (_, i) => {
            const angulo = i * Math.PI * 2 / 72;
            return [radio + r * Math.cos(angulo), radio + r * Math.sin(angulo), 0];
        }));
    }
    if (pieza.forma === 'barra') {
        const ancho = size * (parseFloat(pieza.estilo['--len']) || 0) * (pieza.clase.includes('wire-edge') ? 0.5 : 1);
        return [[[0, -line / 2, 0], [ancho, -line / 2, 0], [ancho, line / 2, 0], [0, line / 2, 0]]];
    }
    const inset = pieza.clase.includes('wire-face') ? size * 0.12 : size * 0.19;
    const grosor = pieza.grosor ?? line;
    const caja = (borde) => [[borde, borde, 0], [size - borde, borde, 0], [size - borde, size - borde, 0], [borde, size - borde, 0]];
    return [caja(inset), caja(inset + grosor)];
}
