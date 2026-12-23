// Hero «piezas sueltas» — motor de la etapa 2 (prototipo animado).
// Núcleo puro (sin DOM): estadoEn(t, poses) y estadoManual(...) se pueden importar
// desde Node para probar la línea de tiempo. El DOM se toca recién en iniciar().

export const PIEZAS = ['E', 'F', 'T', 'X', 'B'];

const CLASE_PIEZA = {
  E: 'pieza--encabezado',
  F: 'pieza--foto',
  T: 'pieza--titulo',
  X: 'pieza--texto',
  B: 'pieza--boton',
};

// Línea de tiempo (ms). Una ronda completa dura 13700; la segunda omite la
// rotura final (13200–13700) y descansa en M3, así que el ciclo dura 26900.
export const DURACION_RONDA = 13700;
export const RONDAS = 2;
export const DURACION_CICLO = 26900;
export const DELTA_MAXIMO = 50;
export const DURACION_ASENTAMIENTO = 140;
export const DURACION_MANUAL = 1340;

// Punto de la ronda que continúa el ciclo al reanudar después de elegir un momento.
export const RETENCION_REANUDAR = { 1: 840, 2: 6900, 3: 9640 };

const ORDEN_ARMAR = ['E', 'F', 'T', 'X', 'B'];
const DEMORAS_ARMAR = { E: 0, F: 70, T: 140, X: 210, B: 280 };
const DURACION_ARMAR = 560;

const ORDEN_ROMPER = ['B', 'X', 'T', 'F', 'E'];
const DEMORAS_ROMPER = { B: 0, X: 40, T: 80, F: 120, E: 160 };
const DURACION_ROMPER = 340;

// ---------- Curva cúbica de Bézier ----------

function bezierEje(a, b, u) {
  const uno = 1 - u;
  return 3 * uno * uno * u * a + 3 * uno * u * u * b + u * u * u;
}

// Evalúa y para una x dada resolviendo x(u)=x por bisección (suficiente y estable).
export function cubicBezier(x1, y1, x2, y2) {
  return function evaluar(t) {
    const x = Math.min(1, Math.max(0, t));
    if (x === 0 || x === 1) return x;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i += 1) {
      const u = (lo + hi) / 2;
      if (bezierEje(x1, x2, u) < x) lo = u;
      else hi = u;
    }
    return bezierEje(y1, y2, (lo + hi) / 2);
  };
}

// Armar: cubic-bezier(0.22, 1, 0.36, 1), el valor de --rw-motion-ease-out en tokens.css.
const CURVA_ARMAR = cubicBezier(0.22, 1, 0.36, 1);
// Romper: cubic-bezier(0.77, 0, 0.175, 1).
const CURVA_ROMPER = cubicBezier(0.77, 0, 0.175, 1);
const CURVA_PRENSA = cubicBezier(0.22, 1, 0.36, 1);

export function limitarDelta(delta) {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return Math.min(delta, DELTA_MAXIMO);
}

// ---------- Trayectorias de las piezas ----------

const SECUENCIAS_RONDA = [
  { inicio: 0, tipo: 'armar', desde: 'scattered', hasta: '1', orden: ORDEN_ARMAR, demoras: DEMORAS_ARMAR, dur: DURACION_ARMAR, curva: CURVA_ARMAR },
  { inicio: 3400, tipo: 'romper', desde: '1', hasta: 'scattered', orden: ORDEN_ROMPER, demoras: DEMORAS_ROMPER, dur: DURACION_ROMPER, curva: CURVA_ROMPER },
  { inicio: 3900, tipo: 'armar', desde: 'scattered', hasta: '2', orden: ORDEN_ARMAR, demoras: DEMORAS_ARMAR, dur: DURACION_ARMAR, curva: CURVA_ARMAR },
  { inicio: 8300, tipo: 'romper', desde: '2', hasta: 'scattered', orden: ORDEN_ROMPER, demoras: DEMORAS_ROMPER, dur: DURACION_ROMPER, curva: CURVA_ROMPER },
  { inicio: 8800, tipo: 'armar', desde: 'scattered', hasta: '3', orden: ORDEN_ARMAR, demoras: DEMORAS_ARMAR, dur: DURACION_ARMAR, curva: CURVA_ARMAR },
  { inicio: 13200, tipo: 'romper', desde: '3', hasta: 'scattered', orden: ORDEN_ROMPER, demoras: DEMORAS_ROMPER, dur: DURACION_ROMPER, curva: CURVA_ROMPER },
];

// Para cada pieza, sus movimientos en orden cronológico (incluyen demora).
const MOVIMIENTOS_PIEZA = {};
for (const pieza of PIEZAS) {
  MOVIMIENTOS_PIEZA[pieza] = SECUENCIAS_RONDA.map((fase) => ({
    inicio: fase.inicio + fase.demoras[pieza],
    fin: fase.inicio + fase.demoras[pieza] + fase.dur,
    desde: fase.desde,
    hasta: fase.hasta,
    curva: fase.curva,
  }));
}

function poseCopia(pose) {
  return { x: pose.x, y: pose.y, r: pose.r, s: pose.s, lift: 0, asentar: 0 };
}

function posePiezaEn(t, pieza, poses) {
  const movimientos = MOVIMIENTOS_PIEZA[pieza];
  let movimiento = null;
  for (const m of movimientos) {
    if (t >= m.inicio) movimiento = m;
    else break;
  }
  if (!movimiento) return poseCopia(poses.scattered[pieza]);

  if (t < movimiento.fin) {
    const p = (t - movimiento.inicio) / (movimiento.fin - movimiento.inicio);
    const e = movimiento.curva(p);
    const a = poses[movimiento.desde][pieza];
    const b = poses[movimiento.hasta][pieza];
    // Asentamiento de 2 px (factor 0..1) en los últimos 140 ms del vuelo.
    const q = (t - (movimiento.fin - DURACION_ASENTAMIENTO)) / DURACION_ASENTAMIENTO;
    const asentar = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0;
    return {
      x: a.x + (b.x - a.x) * e,
      y: a.y + (b.y - a.y) * e,
      r: a.r + (b.r - a.r) * e,
      s: a.s + (b.s - a.s) * e,
      lift: Math.sin(Math.PI * p),
      asentar,
    };
  }
  return poseCopia(poses[movimiento.hasta][pieza]);
}

function hayMovimiento(pieza, t) {
  for (const m of MOVIMIENTOS_PIEZA[pieza]) {
    if (t >= m.inicio && t < m.fin) return true;
  }
  return false;
}

// ---------- Contenido (pesos 0..1 por variante, desacoplado de la pose) ----------

const CONTENIDO_PIEZAS = {
  E: {
    inicial: 'm1',
    variantes: ['m1', 'm2', 'm3'],
    cambios: [
      { desde: 'm1', hasta: 'm2', inicio: 3800, fin: 3900 },
      { desde: 'm2', hasta: 'm3', inicio: 8700, fin: 8900 },
      { desde: 'm3', hasta: 'm1', inicio: 13480, fin: 13680 },
    ],
  },
  F: {
    inicial: 'm1',
    variantes: ['m1', 'm2'],
    cambios: [
      { desde: 'm1', hasta: 'm2', inicio: 6100, fin: 6400 },
      { desde: 'm2', hasta: 'm1', inicio: 13480, fin: 13680 },
    ],
  },
  T: {
    inicial: 'm1',
    variantes: ['m1', 'm2', 'm3'],
    cambios: [
      { desde: 'm1', hasta: 'm2', inicio: 5500, fin: 5740 },
      { desde: 'm2', hasta: 'm3', inicio: 8700, fin: 8900 },
      { desde: 'm3', hasta: 'm1', inicio: 13480, fin: 13680 },
    ],
  },
  X: {
    inicial: 'm1',
    variantes: ['m1', 'm3'],
    cambios: [
      { desde: 'm1', hasta: 'm3', inicio: 8700, fin: 8900 },
      { desde: 'm3', hasta: 'm1', inicio: 13480, fin: 13680 },
    ],
  },
  B: {
    inicial: 'm1',
    variantes: ['m1', 'm2', 'm3'],
    cambios: [
      { desde: 'm1', hasta: 'm2', inicio: 3800, fin: 3900 },
      { desde: 'm2', hasta: 'm3', inicio: 8700, fin: 8900 },
      { desde: 'm3', hasta: 'm1', inicio: 13480, fin: 13680 },
    ],
  },
};

function pesosEn(t, def, secuencial) {
  let actual = def.inicial;
  for (const cambio of def.cambios) {
    if (t < cambio.inicio) break;
    if (t < cambio.fin) {
      const p = (t - cambio.inicio) / (cambio.fin - cambio.inicio);
      const pesos = {};
      for (const v of def.variantes) pesos[v] = 0;
      if (secuencial) {
        // Texto: el viejo se va del todo en la primera mitad; el nuevo entra en la segunda.
        if (p < 0.5) pesos[cambio.desde] = 1 - 2 * p;
        else pesos[cambio.hasta] = 2 * p - 1;
      } else {
        // Foto: cruce lineal de opacidades.
        pesos[cambio.desde] = 1 - p;
        pesos[cambio.hasta] = p;
      }
      return { pesos, objetivo: cambio.hasta };
    }
    actual = cambio.hasta;
  }
  const pesos = {};
  for (const v of def.variantes) pesos[v] = v === actual ? 1 : 0;
  return { pesos, objetivo: actual };
}

function chipEn(t) {
  if (t < 6000 || t >= 8800) return 0;
  if (t < 6100) return (t - 6000) / 100;
  if (t < 8700) return 1;
  return 1 - (t - 8700) / 100;
}

function pressEn(t) {
  if (t <= 6700 || t >= 6850) return 0;
  if (t < 6760) return CURVA_PRENSA((t - 6700) / 60);
  return 1 - CURVA_PRENSA((t - 6760) / 90);
}

function contenidoEn(t) {
  const contenido = { objetivo: {} };
  let pesosTitulo = null;
  for (const pieza of PIEZAS) {
    const res = pesosEn(t, CONTENIDO_PIEZAS[pieza], pieza !== 'F');
    contenido[pieza] = res.pesos;
    contenido.objetivo[pieza] = res.objetivo;
    if (pieza === 'T') pesosTitulo = res.pesos;
  }
  const edicionTitulo = t >= 5400 && t < 8700 ? 1 : 0;
  let caretTitulo = null;
  if (edicionTitulo) caretTitulo = (pesosTitulo?.m2 ?? 0) >= 0.5 ? 'm2' : 'm1';
  contenido.edicionTitulo = edicionTitulo;
  contenido.caretTitulo = caretTitulo;
  contenido.chipFoto = chipEn(t);
  contenido.burbuja = t >= 8700 && t < 13480;
  contenido.pressBoton = pressEn(t);
  return contenido;
}

function momentoEn(t) {
  if (t < 3900) return 1;
  if (t < 8800) return 2;
  return 3;
}

function faseEn(t) {
  if (t < 840) return 'armar';
  if (t < 3400) return 'sostener';
  if (t < 3900) return 'romper';
  if (t < 4740) return 'armar';
  if (t < 8300) return 'sostener';
  if (t < 8800) return 'romper';
  if (t < 9640) return 'armar';
  if (t < 13200) return 'sostener';
  return 'romper';
}

function poseReposoEn(t, activo, press) {
  if (activo || press !== 0) return null;
  if (t >= 840 && t < 3400) return '1';
  if (t >= 4740 && t < 8300) return '2';
  if (t >= 9640 && t < 13200) return '3';
  return null;
}

function estadoRonda(localT, poses) {
  const piezas = {};
  for (const pieza of PIEZAS) piezas[pieza] = posePiezaEn(localT, pieza, poses);

  const contenido = contenidoEn(localT);
  const press = contenido.pressBoton;
  if (press !== 0) {
    // Prensa del botón: escala uniforme 0.96 en el pico.
    piezas.B.s *= 1 - 0.04 * press;
  }

  let activo = false;
  for (const pieza of PIEZAS) {
    if (hayMovimiento(pieza, localT)) {
      activo = true;
      break;
    }
  }
  const poseReposo = poseReposoEn(localT, activo, press);
  return {
    piezas,
    contenido,
    momento: momentoEn(localT),
    fase: faseEn(localT),
    reposo: poseReposo !== null,
    poseReposo,
  };
}

function estadoFinal(poses) {
  const piezas = {};
  for (const pieza of PIEZAS) piezas[pieza] = poseCopia(poses['3'][pieza]);
  return {
    piezas,
    contenido: {
      E: { m1: 0, m2: 0, m3: 1 },
      F: { m1: 0, m2: 1 },
      T: { m1: 0, m2: 0, m3: 1 },
      X: { m1: 0, m3: 1 },
      B: { m1: 0, m2: 0, m3: 1 },
      objetivo: { E: 'm3', F: 'm2', T: 'm3', X: 'm3', B: 'm3' },
      edicionTitulo: 0,
      caretTitulo: null,
      chipFoto: 0,
      burbuja: true,
      pressBoton: 0,
    },
    momento: 3,
    fase: 'final',
    reposo: true,
    poseReposo: '3',
  };
}

// Estado puro en el tiempo t (ms) del ciclo de dos rondas.
export function estadoEn(t, poses) {
  const tiempo = Number(t);
  if (!Number.isFinite(tiempo) || tiempo >= DURACION_CICLO) return estadoFinal(poses);
  if (tiempo <= 0) {
    const est = estadoRonda(0, poses);
    est.ronda = 1;
    return est;
  }
  if (tiempo < DURACION_RONDA) {
    const est = estadoRonda(tiempo, poses);
    est.ronda = 1;
    return est;
  }
  const local = tiempo - DURACION_RONDA;
  const est = estadoRonda(local, poses);
  est.ronda = 2;
  return est;
}

// ---------- Elección manual de un momento ----------

const MANUAL_BREAK_INICIO = 0;
const MANUAL_ARMAR_INICIO = 500;
const MANUAL_MEZCLA_INICIO = 260;
const MANUAL_MEZCLA_FIN = 460;
const MANUAL_BURBUJA_CAMBIO = 360;

function contenidoFinalDe(destino) {
  const nombre = String(destino);
  const objetivos = {
    1: { E: 'm1', F: 'm1', T: 'm1', X: 'm1', B: 'm1' },
    2: { E: 'm2', F: 'm2', T: 'm2', X: 'm1', B: 'm2' },
    3: { E: 'm3', F: 'm2', T: 'm3', X: 'm3', B: 'm3' },
  };
  const objetivo = objetivos[nombre] || objetivos[1];
  const variantes = {
    E: ['m1', 'm2', 'm3'],
    F: ['m1', 'm2'],
    T: ['m1', 'm2', 'm3'],
    X: ['m1', 'm3'],
    B: ['m1', 'm2', 'm3'],
  };
  const contenido = { objetivo: { ...objetivo } };
  for (const pieza of PIEZAS) {
    const pesos = {};
    for (const v of variantes[pieza]) pesos[v] = v === objetivo[pieza] ? 1 : 0;
    contenido[pieza] = pesos;
  }
  contenido.edicionTitulo = nombre === '2' ? 1 : 0;
  contenido.caretTitulo = nombre === '2' ? 'm2' : null;
  contenido.chipFoto = nombre === '2' ? 1 : 0;
  contenido.burbuja = nombre === '3';
  contenido.pressBoton = 0;
  return contenido;
}

function poseManualPieza(ms, pieza, inicio, poses, destino) {
  const origen = inicio.piezas[pieza];
  const liftInicial = origen.lift ?? 0;
  const asentarInicial = origen.asentar ?? 0;

  const breakInicio = MANUAL_BREAK_INICIO + DEMORAS_ROMPER[pieza];
  const breakFin = breakInicio + DURACION_ROMPER;

  if (ms < breakInicio) {
    return {
      x: origen.x,
      y: origen.y,
      r: origen.r,
      s: origen.s,
      lift: liftInicial,
      asentar: asentarInicial,
    };
  }
  if (ms < breakFin) {
    const p = (ms - breakInicio) / DURACION_ROMPER;
    const e = CURVA_ROMPER(p);
    const destinoPose = poses.scattered[pieza];
    const q = (ms - (breakFin - DURACION_ASENTAMIENTO)) / DURACION_ASENTAMIENTO;
    const bump = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0;
    return {
      x: origen.x + (destinoPose.x - origen.x) * e,
      y: origen.y + (destinoPose.y - origen.y) * e,
      r: origen.r + (destinoPose.r - origen.r) * e,
      s: origen.s + (destinoPose.s - origen.s) * e,
      lift: Math.min(1, (1 - p) * liftInicial + Math.sin(Math.PI * p)),
      asentar: Math.min(1, (1 - p) * asentarInicial + bump),
    };
  }

  const armarInicio = MANUAL_ARMAR_INICIO + DEMORAS_ARMAR[pieza];
  const armarFin = armarInicio + DURACION_ARMAR;
  if (ms < armarInicio) return poseCopia(poses.scattered[pieza]);
  if (ms < armarFin) {
    const p = (ms - armarInicio) / DURACION_ARMAR;
    const e = CURVA_ARMAR(p);
    const a = poses.scattered[pieza];
    const b = poses[destino][pieza];
    const q = (ms - (armarFin - DURACION_ASENTAMIENTO)) / DURACION_ASENTAMIENTO;
    const asentar = q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0;
    return {
      x: a.x + (b.x - a.x) * e,
      y: a.y + (b.y - a.y) * e,
      r: a.r + (b.r - a.r) * e,
      s: a.s + (b.s - a.s) * e,
      lift: Math.sin(Math.PI * p),
      asentar,
    };
  }
  return poseCopia(poses[destino][pieza]);
}

function contenidoManual(ms, inicio, destino) {
  const objetivoCont = contenidoFinalDe(destino);
  const contInicio = inicio.contenido;
  const q = Math.min(1, Math.max(0, (ms - MANUAL_MEZCLA_INICIO) / (MANUAL_MEZCLA_FIN - MANUAL_MEZCLA_INICIO)));

  if (q <= 0) {
    const copia = {
      objetivo: { ...objetivoCont.objetivo },
      edicionTitulo: contInicio.edicionTitulo ?? 0,
      caretTitulo: contInicio.caretTitulo ?? null,
      chipFoto: contInicio.chipFoto ?? 0,
      burbuja: Boolean(contInicio.burbuja),
      pressBoton: contInicio.pressBoton ?? 0,
    };
    for (const pieza of PIEZAS) copia[pieza] = { ...(contInicio[pieza] || {}) };
    return copia;
  }

  if (q >= 1) {
    const copia = { ...objetivoCont, objetivo: { ...objetivoCont.objetivo } };
    for (const pieza of PIEZAS) copia[pieza] = { ...objetivoCont[pieza] };
    return copia;
  }

  const contenido = {
    objetivo: { ...objetivoCont.objetivo },
    edicionTitulo: (contInicio.edicionTitulo ?? 0) + ((objetivoCont.edicionTitulo ?? 0) - (contInicio.edicionTitulo ?? 0)) * q,
    chipFoto: (contInicio.chipFoto ?? 0) + ((objetivoCont.chipFoto ?? 0) - (contInicio.chipFoto ?? 0)) * q,
    pressBoton: (contInicio.pressBoton ?? 0) * (1 - q),
    burbuja: ms < MANUAL_BURBUJA_CAMBIO ? Boolean(contInicio.burbuja) : objetivoCont.burbuja,
    caretTitulo: ms < MANUAL_BURBUJA_CAMBIO ? (contInicio.caretTitulo ?? null) : objetivoCont.caretTitulo,
  };
  for (const pieza of PIEZAS) {
    const origen = contInicio[pieza] || {};
    const destino = objetivoCont[pieza];
    const pesos = {};
    if (pieza === 'F') {
      // La foto conserva su cruce lineal.
      for (const v of Object.keys(destino)) {
        const a = origen[v] ?? 0;
        const b = destino[v];
        pesos[v] = a + (b - a) * q;
      }
    } else {
      for (const v of Object.keys(destino)) pesos[v] = 0;
      const varianteDestino = Object.keys(destino).find((v) => destino[v] === 1) || null;
      let varianteOrigen = null;
      let pesoOrigen = 0;
      for (const [v, w] of Object.entries(origen)) {
        if (w > pesoOrigen) {
          varianteOrigen = v;
          pesoOrigen = w;
        }
      }
      if (varianteOrigen && varianteOrigen === varianteDestino) {
        pesos[varianteDestino] = pesoOrigen + (1 - pesoOrigen) * q;
      } else if (q < 0.5) {
        if (varianteOrigen && Object.prototype.hasOwnProperty.call(pesos, varianteOrigen)) {
          pesos[varianteOrigen] = pesoOrigen * (1 - 2 * q);
        }
      } else if (varianteDestino) {
        pesos[varianteDestino] = 2 * q - 1;
      }
    }
    contenido[pieza] = pesos;
  }
  return contenido;
}

// Estado puro de la transición manual: rompe desde la instantánea actual y arma
// el momento elegido. Es interrumpible pasando el estado parcial como inicio.
export function estadoManual(ms, inicio, poses, destino) {
  const tiempo = Math.min(DURACION_MANUAL, Math.max(0, Number(ms) || 0));
  const nombre = String(destino);
  const piezas = {};
  for (const pieza of PIEZAS) piezas[pieza] = poseManualPieza(tiempo, pieza, inicio, poses, nombre);
  const contenido = contenidoManual(tiempo, inicio, nombre);
  const reposo = tiempo >= DURACION_MANUAL;
  return {
    piezas,
    contenido,
    momento: Number(nombre),
    fase: tiempo < MANUAL_ARMAR_INICIO ? 'manual-romper' : 'manual-armar',
    reposo,
    poseReposo: reposo ? nombre : null,
  };
}

// ---------- Navegador ----------

function numeroCss(valor, porDefecto) {
  if (valor == null) return porDefecto;
  const n = Number.parseFloat(String(valor).trim());
  return Number.isFinite(n) ? n : porDefecto;
}

function redondear(n, decimales = 3) {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
}

function iniciar() {
  const escenario = document.querySelector('.hero-piezas');
  if (!escenario) return;
  const marco = escenario.parentElement;
  const controles = document.querySelector('.hero-piezas-controles');
  const botonesMomento = Array.from(document.querySelectorAll('.hero-piezas-momento'));
  const botonControl = document.querySelector('.hero-piezas-control');
  const descripcion = document.querySelector('[data-descripcion-momento]');
  const anuncio = document.querySelector('[data-anuncio]');

  const piezasEl = {};
  for (const pieza of PIEZAS) piezasEl[pieza] = escenario.querySelector('.' + CLASE_PIEZA[pieza]);

  const ESPECIFICACION_CONTENIDO = {
    E: { variantes: ['m1', 'm2', 'm3'], selector: '.pieza__encabezado--' },
    T: { variantes: ['m1', 'm2', 'm3'], selector: '.pieza__titulo--' },
    X: { variantes: ['m1', 'm3'], selector: '.pieza__texto--' },
    B: { variantes: ['m1', 'm2', 'm3'], selector: '.pieza__boton--' },
  };
  const spans = {};
  for (const [pieza, def] of Object.entries(ESPECIFICACION_CONTENIDO)) {
    spans[pieza] = {};
    for (const v of def.variantes) {
      spans[pieza][v] = piezasEl[pieza].querySelector(def.selector + v);
    }
  }
  const fotoEl = piezasEl.F.querySelector('.pieza__foto');
  const chipEl = piezasEl.F.querySelector('.pieza__chip-foto');

  const FRASES = {
    1: 'Momento 1, se arma: el encabezado, la foto, el título, el texto y el botón de la página de Vivero La Tipa ya están en su lugar.',
    2: 'Momento 2, la cambiás vos: el título está en edición y el botón dice Guardar cambios.',
    3: 'Momento 3, pueden escribirte: el título y el texto forman un mensaje de ejemplo y el botón dice Responder.',
  };

  // Preload de las dos fotos para que el cruce de 300 ms no parpadee.
  for (const archivo of ['vivero-macetas.webp', 'lavanda-macetas.webp']) {
    const img = new Image();
    img.src = new URL('./img/' + archivo, import.meta.url).href;
  }

  escenario.setAttribute('data-prototipo', '');
  escenario.setAttribute('aria-hidden', 'true');
  if (controles) controles.hidden = false;

  const NOMBRES_POSE = ['scattered', '1', '2', '3'];

  // Lee las poses desde la CSS para el layout actual, de forma síncrona y
  // restaurando data-moment antes de que el navegador pinte.
  function leerPoses() {
    const anterior = escenario.getAttribute('data-moment');
    const resultado = {};
    for (const nombre of NOMBRES_POSE) {
      escenario.setAttribute('data-moment', nombre);
      const pose = {};
      for (const pieza of PIEZAS) {
        const cs = getComputedStyle(piezasEl[pieza]);
        pose[pieza] = {
          x: numeroCss(cs.getPropertyValue('--x'), 0),
          y: numeroCss(cs.getPropertyValue('--y'), 0),
          r: numeroCss(cs.getPropertyValue('--r'), 0),
          s: numeroCss(cs.getPropertyValue('--s'), 1),
        };
      }
      resultado[nombre] = pose;
    }
    if (anterior === null) escenario.removeAttribute('data-moment');
    else escenario.setAttribute('data-moment', anterior);
    return resultado;
  }

  let poses = leerPoses();

  function visibleAhora() {
    const rect = escenario.getBoundingClientRect();
    const alto = window.innerHeight || document.documentElement.clientHeight || 0;
    if (rect.height <= 0 || alto <= 0) return true;
    const visible = Math.max(0, Math.min(rect.bottom, alto) - Math.max(rect.top, 0));
    return visible / rect.height >= 0.25;
  }

  const app = {
    modo: 'auto', // auto | manual | momento | fin | reducido
    tiempo: 0,
    pausado: false,
    manual: null,
    momentoActual: 1,
    momentoReducido: 1,
    oculto: 'IntersectionObserver' in window ? !visibleAhora() : false,
  };

  const ui = { momento: null, etiqueta: null, controlOculto: null };
  let rafId = null;
  let ultimoTs = null;
  let anuncioPendiente = 0;

  function estadoActual() {
    if (app.modo === 'reducido') return estadoEn(RETENCION_REANUDAR[app.momentoReducido], poses);
    if (app.modo === 'manual' && app.manual) {
      return estadoManual(app.manual.ms, app.manual.inicio, poses, app.manual.destino);
    }
    if (app.modo === 'momento') return estadoEn(RETENCION_REANUDAR[app.momentoActual], poses);
    if (app.modo === 'fin') return estadoEn(DURACION_CICLO, poses);
    return estadoEn(app.tiempo, poses);
  }

  const PROPIEDADES_POSE = ['--x', '--y', '--r', '--s', '--asentar', '--lift'];

  function aplicarEstado(estado) {
    if (estado.reposo && estado.poseReposo) {
      // Sin variables inline: manda la CSS para la pose de reposo.
      escenario.setAttribute('data-moment', estado.poseReposo);
      for (const pieza of PIEZAS) {
        const el = piezasEl[pieza];
        for (const prop of PROPIEDADES_POSE) el.style.removeProperty(prop);
      }
    } else {
      for (const pieza of PIEZAS) {
        const el = piezasEl[pieza];
        const q = estado.piezas[pieza];
        el.style.setProperty('--x', String(redondear(q.x, 4)));
        el.style.setProperty('--y', String(redondear(q.y, 4)));
        el.style.setProperty('--r', String(redondear(q.r, 4)));
        el.style.setProperty('--s', String(redondear(q.s, 4)));
        el.style.setProperty('--asentar', String(redondear(q.asentar, 4)));
        el.style.setProperty('--lift', String(redondear(q.lift, 4)));
      }
    }

    const cont = estado.contenido;
    const objetivo = cont.objetivo;
    escenario.setAttribute('data-e', objetivo.E);
    escenario.setAttribute('data-f', objetivo.F);
    escenario.setAttribute('data-t', objetivo.T);
    escenario.setAttribute('data-x', objetivo.X);
    escenario.setAttribute('data-b', objetivo.B);

    for (const [pieza, def] of Object.entries(ESPECIFICACION_CONTENIDO)) {
      const pesos = cont[pieza];
      const objetivoPieza = objetivo[pieza];
      let coincide = true;
      for (const v of def.variantes) {
        const esperado = v === objetivoPieza ? 1 : 0;
        if (Math.abs((pesos[v] ?? 0) - esperado) > 0.0001) {
          coincide = false;
          break;
        }
      }
      for (const v of def.variantes) {
        const el = spans[pieza][v];
        if (!el) continue;
        if (coincide) el.style.removeProperty('opacity');
        else el.style.opacity = String(redondear(pesos[v] ?? 0, 4));
      }
    }

    const pesoFoto = cont.F.m2 ?? 0;
    const fotoObjetivo = objetivo.F === 'm2' ? 1 : 0;
    if (Math.abs(pesoFoto - fotoObjetivo) > 0.0001) {
      fotoEl.style.setProperty('--foto-op', String(redondear(pesoFoto, 4)));
    } else {
      fotoEl.style.removeProperty('--foto-op');
    }

    const chip = cont.chipFoto ?? 0;
    if (chip > 0.0001) escenario.setAttribute('data-chip-foto', '');
    else escenario.removeAttribute('data-chip-foto');
    if (chip > 0.0001 && chip < 0.9999) {
      chipEl.style.setProperty('--chip-op', String(redondear(chip, 4)));
    } else {
      chipEl.style.removeProperty('--chip-op');
    }

    if ((cont.edicionTitulo ?? 0) > 0.0001) escenario.setAttribute('data-editando-titulo', '');
    else escenario.removeAttribute('data-editando-titulo');

    if (cont.caretTitulo) escenario.setAttribute('data-caret', cont.caretTitulo);
    else escenario.removeAttribute('data-caret');

    if (cont.burbuja) escenario.setAttribute('data-burbuja', '');
    else escenario.removeAttribute('data-burbuja');

    if (controles) {
      controles.dataset.ejemplo = objetivo.E === 'm3' ? 'oculto' : 'visible';
    }
  }

  function etiquetaControl() {
    if (app.modo === 'fin') return 'Ver de nuevo';
    if (app.modo === 'momento' || app.pausado) return 'Reanudar animación';
    return 'Pausar animación';
  }

  function actualizarUI(estado) {
    const momento = String(estado.momento);
    if (ui.momento !== momento) {
      ui.momento = momento;
      for (const boton of botonesMomento) {
        boton.setAttribute('aria-pressed', String(boton.dataset.momento === momento));
      }
      if (descripcion) descripcion.textContent = FRASES[momento] || '';
    }
    const etiqueta = etiquetaControl();
    if (botonControl && ui.etiqueta !== etiqueta) {
      ui.etiqueta = etiqueta;
      botonControl.textContent = etiqueta;
    }
    if (botonControl) {
      const oculto = app.modo === 'reducido';
      if (ui.controlOculto !== oculto) {
        ui.controlOculto = oculto;
        botonControl.hidden = oculto;
      }
    }
  }

  function render() {
    const estado = estadoActual();
    aplicarEstado(estado);
    actualizarUI(estado);
  }

  function anunciar(momento) {
    if (!anuncio) return;
    const frase = FRASES[String(momento)] || '';
    window.clearTimeout(anuncioPendiente);
    anuncio.textContent = '';
    anuncioPendiente = window.setTimeout(() => {
      anuncio.textContent = frase;
    }, 40);
  }

  function debeCorrer() {
    if (app.modo === 'reducido') return false;
    if (app.modo !== 'auto' && app.modo !== 'manual') return false;
    if (app.pausado) return false;
    if (app.oculto) return false;
    if (document.hidden) return false;
    return true;
  }

  function iniciarReloj() {
    if (rafId !== null || !debeCorrer()) return;
    ultimoTs = null;
    rafId = requestAnimationFrame(tic);
  }

  function detenerReloj() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    ultimoTs = null;
  }

  function sincronizarReloj() {
    if (debeCorrer()) iniciarReloj();
    else detenerReloj();
  }

  function tic(ts) {
    rafId = null;
    if (!debeCorrer()) {
      ultimoTs = null;
      return;
    }
    const dt = ultimoTs === null ? 0 : limitarDelta(ts - ultimoTs);
    ultimoTs = ts;

    if (app.modo === 'auto') {
      app.tiempo = Math.min(DURACION_CICLO, app.tiempo + dt);
      if (app.tiempo >= DURACION_CICLO) {
        app.tiempo = DURACION_CICLO;
        app.modo = 'fin';
        app.manual = null;
      }
    } else if (app.modo === 'manual' && app.manual) {
      app.manual.ms = Math.min(DURACION_MANUAL, app.manual.ms + dt);
      if (app.manual.ms >= DURACION_MANUAL) {
        app.momentoActual = Number(app.manual.destino);
        app.modo = 'momento';
        app.manual = null;
      }
    }

    render();
    if (debeCorrer()) rafId = requestAnimationFrame(tic);
    else ultimoTs = null;
  }

  // ---------- Controles ----------

  for (const boton of botonesMomento) {
    boton.addEventListener('click', () => {
      const destino = String(boton.dataset.momento);
      if (app.modo === 'reducido') {
        app.momentoReducido = Number(destino);
        render();
        anunciar(destino);
        return;
      }
      const actual = estadoActual();
      app.modo = 'manual';
      app.manual = { inicio: actual, destino, ms: 0 };
      app.pausado = false;
      render();
      anunciar(destino);
      sincronizarReloj();
    });
  }

  if (botonControl) {
    botonControl.addEventListener('click', () => {
      if (app.modo === 'reducido') return;
      if (app.modo === 'fin') {
        app.modo = 'auto';
        app.tiempo = 0;
        app.pausado = false;
        app.manual = null;
        render();
        sincronizarReloj();
        return;
      }
      if (app.modo === 'momento') {
        app.modo = 'auto';
        app.tiempo = RETENCION_REANUDAR[app.momentoActual] ?? 0;
        app.pausado = false;
        app.manual = null;
        render();
        sincronizarReloj();
        return;
      }
      app.pausado = !app.pausado;
      sincronizarReloj();
      render();
    });
  }

  // ---------- Visibilidad, pestaña y breakpoint ----------

  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[entradas.length - 1];
        app.oculto = entrada.intersectionRatio < 0.25;
        sincronizarReloj();
      },
      { threshold: [0, 0.25, 0.5, 1] },
    );
    observador.observe(escenario);
  }

  document.addEventListener('visibilitychange', () => {
    sincronizarReloj();
  });

  function esCelular(ancho) {
    return ancho <= 420;
  }

  let eraCelular = esCelular(marco ? marco.getBoundingClientRect().width : Infinity);
  if ('ResizeObserver' in window && marco) {
    const observadorTamano = new ResizeObserver((entradas) => {
      const ancho = entradas[entradas.length - 1].contentRect.width;
      const ahoraCelular = esCelular(ancho);
      if (ahoraCelular === eraCelular) return;
      eraCelular = ahoraCelular;
      poses = leerPoses();
      render();
    });
    observadorTamano.observe(marco);
  }

  // ---------- Movimiento reducido y arranque ----------

  const mqlReduccion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function aplicarPreferenciaReduccion() {
    if (mqlReduccion.matches) {
      detenerReloj();
      app.modo = 'reducido';
      app.momentoReducido = 1;
      app.pausado = false;
      app.manual = null;
      render();
      return;
    }
    if (app.modo === 'reducido') {
      app.modo = 'auto';
      app.tiempo = 0;
      app.pausado = false;
      app.manual = null;
      render();
      sincronizarReloj();
    }
  }

  const parametros = new URLSearchParams(window.location.search);
  const valorT = parametros.get('t');
  const tiempoPedido = valorT !== null && valorT.trim() !== '' ? Number(valorT) : NaN;

  if (mqlReduccion.matches) {
    app.modo = 'reducido';
    app.momentoReducido = 1;
    render();
  } else if (Number.isFinite(tiempoPedido)) {
    app.modo = 'auto';
    app.tiempo = Math.min(Math.max(tiempoPedido, 0), DURACION_RONDA);
    app.pausado = true;
    render();
  } else {
    app.modo = 'auto';
    app.tiempo = 0;
    app.pausado = false;
    render();
    sincronizarReloj();
  }

  if (typeof mqlReduccion.addEventListener === 'function') {
    mqlReduccion.addEventListener('change', aplicarPreferenciaReduccion);
  } else if (typeof mqlReduccion.addListener === 'function') {
    mqlReduccion.addListener(aplicarPreferenciaReduccion);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
}
