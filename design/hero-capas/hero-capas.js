// Hero «capas» — prototipo animado (design/hero-capas/prototipo.html).
//
// Núcleo puro (sin DOM): estadoEn(t, poses, opciones), estadoCapa(...),
// estadoRetorno(...), estadoArranque(...) y reanudarEn(...) se pueden importar
// desde Node para probar la línea de tiempo. El DOM se toca recién en iniciar().
//
// Una sola pasada: entrada de planos → vuelo/encastre de piezas → descanso →
// cambio de foto → mensaje → reposo final (composición con la foto nueva).
// Criterios de movimiento: solo transform y opacity; un reloj rAF con delta
// acotado; poses leídas de la CSS; entradas ease-out y salidas más cortas;
// caídas con un muelle amortiguado de un solo rebote muy chico (<= 1 %).

export const PIEZAS = ['encabezado', 'titulo', 'texto', 'foto', 'boton', 'tarjeta-montana', 'tarjeta-lago', 'tarjeta-bosque'];
export const PLANOS = ['estructura', 'contenido', 'placa'];
export const CAPAS = ['diseno', 'contenido', 'estructura'];
export const ORDEN_BASE = ['placa', 'contenido', 'estructura'];
export const MOVILES = ['foto', 'boton', 'tarjeta-montana', 'tarjeta-lago', 'tarjeta-bosque'];
export const CAPA_A_PLANO = { diseno: 'placa', contenido: 'contenido', estructura: 'estructura' };

const PLANO_A_CAPA = { placa: 'diseno', contenido: 'contenido', estructura: 'estructura' };
const INDICE_ORIGINAL = { placa: 0, contenido: 1, estructura: 2 };
const Z_BASE = { estructura: 1, contenido: 2, placa: 3 };
const SUELTAS = new Set(['foto', 'boton', 'tarjeta-montana', 'tarjeta-lago', 'tarjeta-bosque']);
const CAMPOS_PIEZA = [
  'x', 'y', 's', 'r', 'o', 'casa', 'suelta', 'nueva', 'nuevaSuelta',
  'sombra', 'sombraNueva', 'tenue', 'sombraEscala', 'sombraNuevaEscala',
  'sx', 'sy', 'ss', 'sr', 'nx', 'ny', 'ns', 'nr',
];

export const DELTA_MAXIMO = 50;

// ---------- Entrada de planos (mismos valores que view.js / tokens.css) ----------
// 740 + 460 + 600 acumulados; opacidad 0->1 y desplazamiento ±4 % / 10 px con
// cubic-bezier(0.22, 1, 0.36, 1) (--rw-motion-ease-out).
export const ENTRADA = [
  { plano: 'estructura', demora: 0, duracion: 740, signo: -1 },
  { plano: 'contenido', demora: 740, duracion: 460, signo: 1 },
  { plano: 'placa', demora: 1200, duracion: 600, signo: -1 },
];
export const ENTRADA_FIN = 1800;
export const ENTRADA_X = 4; // cqw (4 % del plano)
export const ENTRADA_Y = 1.852; // cqw (10 px de 540)

export const PIEZAS_INICIO = 1800;
export const HOVER_LIFT = 3.6; // cqw: punto de espera sobre la caja
export const ARCO = 3.0; // cqw: comba del acercamiento (solo vertical)
export const LEVANTAR = 3.8; // cqw: levante de piezas (3-4 % del lienzo)

// Vuelo de entrada: encabezado, título, texto, foto, botón, tarjetas.
// Solapados, escalonados 70-110 ms, 600-800 ms cada uno.
export const VUELO = {
  encabezado: { demora: 0, acerca: 380, caida: 240 },
  titulo: { demora: 90, acerca: 380, caida: 260 },
  texto: { demora: 180, acerca: 360, caida: 260 },
  foto: { demora: 270, acerca: 440, caida: 280 },
  boton: { demora: 360, acerca: 400, caida: 280 },
  'tarjeta-montana': { demora: 450, acerca: 380, caida: 260 },
  'tarjeta-lago': { demora: 520, acerca: 360, caida: 260 },
  'tarjeta-bosque': { demora: 600, acerca: 340, caida: 260 },
};

// Celular: solo foto, botón y las tarjetas como grupo; encabezado, título y
// texto llegan con la placa (quedan en su caja).
export const VUELO_MOVIL = {
  encabezado: null,
  titulo: null,
  texto: null,
  foto: { demora: 0, acerca: 400, caida: 280 },
  boton: { demora: 250, acerca: 360, caida: 280 },
  'tarjeta-montana': { demora: 500, acerca: 360, caida: 260 },
  'tarjeta-lago': { demora: 500, acerca: 360, caida: 260 },
  'tarjeta-bosque': { demora: 500, acerca: 360, caida: 260 },
};

// Pila de capas: mismos valores que view.js (rw-blocks/hero).
export const SLOT_STEP = 14;
export const EXTRACTION_X = 25;
export const EXTRACTION_Y = 9;
export const CLEARANCE_SCALE = 0.46;
export const STACK_DURACION = 900;

export const CRUCE = 180;
export const DURACION_RETORNO = 520;
export const DURACION_ARRANQUE = 420; // fundido previo al arranque (espera de imágenes)

// ---------- Línea de tiempo (ms absolutos) ----------
export const TIEMPOS = {
  armado: 3020, // todas las piezas asentadas
  retencion: 2400,
  cambio: 5420, // 3020 + 2400 (descanso)
  cambioDur: 4060, // incluye el cruce de 180 ms al volver a la composición
  mensaje: 9480, // 5420 + 4060
  mensajeDur: 5560, // botón → tarjetas → mensaje (3.6 s) → Lago reasienta
  finCiclo: 15040, // 9480 + 5560: reposo final con la foto nueva
};
export const DURACION_CICLO = TIEMPOS.finCiclo;

// Sub-tiempos del cambio de foto (relativos al inicio de `cambio`).
const CAMBIO = {
  cruceFin: 180,
  levantaFin: 400,
  viajaFin: 820,
  nuevaApareceIni: 440,
  nuevaAcercaFin: 860,
  nuevaCaidaDur: 280,
  nuevaFin: 1140,
  viejaSaleIni: 3740,
  viejaSaleFin: 4060,
  overlaySalidaFin: 4000,
};

// Sub-tiempos del mensaje (relativos al inicio de `mensaje`).
const MENSAJE = {
  pulsoFin: 180,
  tarjetasIni: 200,
  tarjetasPaso: 45,
  tarjetaEntraIni: 900,
  tarjetaEntraFin: 1360,
  tarjetaSaleIni: 4960,
  tarjetaSaleFin: 5180,
  lagoCaidaIni: 5180,
  sueltaIni: 5180,
  sueltaFin: 5380,
};

// Selección de capa.
const OTROS_DURACION = 520;
const SALIDA_DURACION = 260;
const PLANOS_OP_DURACION = 300;
const PLANOS_RESOLVER = 420;
const CRUCE_PILA = 120;
const LEVANTAR_DUR = 300;
const LEVANTAR_PAUSA = 120;
const LEVANTAR_CAIDA = 380;
const LEVANTAR_PASO = 45;
const LEVANTAR_ALIVIO = 320;

// ---------- Curvas ----------

function bezierEje(a, b, u) {
  const uno = 1 - u;
  return 3 * uno * uno * u * a + 3 * uno * u * u * b + u * u * u;
}

// Evalúa y para una x dada resolviendo x(u) = x por bisección.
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

// cubic-bezier(0.22, 1, 0.36, 1) = --rw-motion-ease-out (tokens.css).
const EASE_OUT = cubicBezier(0.22, 1, 0.36, 1);
// cubic-bezier(0.77, 0, 0.175, 1) para el desplazamiento en pantalla.
const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function suave(u) {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
}
function cerca(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps;
}

export function limitarDelta(delta) {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return Math.min(delta, DELTA_MAXIMO);
}

// ---------- Muelle de caída ----------
// Respuesta al escalón de un resorte subamortiguado, normalizada para que el
// primer contacto con la caja sea en pContacto y el segundo cero en p = 1.
// ζ = 0.55 => rebote ≈ 12.6 % del levante (≈ 0.45 cqw), un solo rebote.
const MUELLE_ZETA = 0.55;
const MUELLE_K = MUELLE_ZETA / Math.sqrt(1 - MUELLE_ZETA * MUELLE_ZETA);
const MUELLE_THETA_CONTACTO = Math.PI - Math.atan(1 / MUELLE_K);
const MUELLE_THETA_FIN = 2 * Math.PI - Math.atan(1 / MUELLE_K);
export const MUELLE = {
  pContacto: MUELLE_THETA_CONTACTO / MUELLE_THETA_FIN,
  reboteMaximo: Math.exp(-Math.PI * MUELLE_K),
};

export function fMuelle(p) {
  if (p >= 1) return 0;
  if (p <= 0) return 1;
  const th = p * MUELLE_THETA_FIN;
  return Math.exp(-MUELLE_K * th) * (Math.cos(th) + MUELLE_K * Math.sin(th));
}

// Desplazamiento vertical de la caída: arranca en -lift (sobre la caja),
// toca 0 en el contacto y rebota apenas por debajo antes de asentarse.
function caidaY(lift, p) {
  return -lift * fMuelle(p);
}

// Acercamiento: x lineal en el parámetro (nunca sobrepasa el destino) e y con
// una comba vertical (Bézier cuadrática con el control elevado).
function arcoY(a, b, e, arco) {
  const cy = (a + b) / 2 - 2 * arco;
  const u = 1 - e;
  return u * u * a + 2 * u * e * cy + e * e * b;
}

// Hundimiento de la placa: ~2 px (0.37 cqw sobre 540) en 70 ms y vuelta en 180.
const DIP = 0.37;
const DIP_DUR = 250;
function dipEn(d) {
  if (d <= 0 || d >= DIP_DUR) return 0;
  if (d < 70) return DIP * EASE_OUT(d / 70);
  return DIP * (1 - EASE_OUT((d - 70) / 180));
}

const CONTACTO_CAMBIO = CAMBIO.nuevaAcercaFin + MUELLE.pContacto * CAMBIO.nuevaCaidaDur;
// Instante absoluto del contacto de la foto nueva: desde aquí la foto nueva es
// la vigente y la original no vuelve en ningún camino.
export const T_CONTACTO_FOTO = TIEMPOS.cambio + CONTACTO_CAMBIO;

// ---------- Estados base ----------

function planoBase() {
  return { x: 0, y: 0, s: 1, o: 1 };
}

function piezaHome(poses, p) {
  const h = poses.home && poses.home[p] ? poses.home[p] : { x: 0, y: 0, s: 1, r: 0 };
  return {
    x: h.x, y: h.y, s: h.s, r: h.r, o: 1,
    casa: 1, suelta: 0, nueva: 0, nuevaSuelta: 0,
    sombra: 0, sombraNueva: 0, tenue: 0, sombraEscala: 1, sombraNuevaEscala: 1,
    sx: 0, sy: 0, ss: 1, sr: 0,
    nx: 0, ny: 0, ns: 1, nr: 0,
  };
}

function piezaHomeFoto(poses, p, fotoNueva) {
  const q = piezaHome(poses, p);
  if (p === 'foto' && fotoNueva) {
    q.casa = 0;
    q.nueva = 1;
  }
  return q;
}

function capasBase() {
  return {
    diseno: { o: 1, guia: 1 },
    contenido: { o: 1, guia: 1 },
    estructura: { o: 1, guia: 1 },
  };
}

// `conNueva`: la foto nueva ocupa la caja (cambio desde el contacto, mensaje,
// reposo final y selección posterior al contacto).
function armarBase(poses, opciones, conNueva) {
  const nueva = Boolean(conNueva);
  const piezas = {};
  for (const p of PIEZAS) piezas[p] = piezaHomeFoto(poses, p, nueva);
  return {
    fase: '',
    reposo: false,
    pila: false,
    capa: null,
    fotoNueva: nueva,
    orden: ORDEN_BASE.slice(),
    z: { ...Z_BASE },
    original: 0,
    comp: 1,
    planos: { estructura: planoBase(), contenido: planoBase(), placa: planoBase() },
    piezas,
    quad: 0,
    chip: { o: 0, s: 1 },
    mensaje: { o: 0, x: 0, y: 0, s: 1 },
    capas: capasBase(),
  };
}

function zDeOrden(orden) {
  const z = { ...Z_BASE };
  const arriba = orden[0];
  if (arriba && arriba !== 'placa') z[arriba] = 5;
  return z;
}

// Recorrido de la tarjeta desde su origen medido (la tarjeta Lago levantada)
// hasta su caja, en cqw del lienzo. Lo mide el renderer una vez por layout.
function deltaTarjeta(opciones) {
  const d = opciones && opciones.tarjeta;
  if (!d) return { x: 0, y: 0 };
  return {
    x: Number.isFinite(d.x) ? d.x : 0,
    y: Number.isFinite(d.y) ? d.y : 0,
  };
}

function indiceLevante(p, movil) {
  if (!movil) return PIEZAS.indexOf(p);
  if (p === 'foto') return 0;
  if (p === 'boton') return 1;
  if (p === 'tarjeta-montana' || p === 'tarjeta-lago' || p === 'tarjeta-bosque') return 2;
  return null;
}

function asignarPieza(destino, origen) {
  for (const k of CAMPOS_PIEZA) destino[k] = origen[k];
}

// Reposo sin animación (arte original completo: reducido, carga previa; sin JS
// no aplica porque el HTML ya trae data-moment="rest").
export function estadoReposo(poses, opciones = {}) {
  const est = armarBase(poses, opciones, false);
  est.fase = 'reposo';
  est.reposo = true;
  est.pila = false;
  est.original = 1;
  est.comp = 0;
  return est;
}

// Reposo final de la pasada: composición (placa + piezas en casa con la foto
// nueva), los tres planos visibles, nada suelto y sin volver al original.
export function estadoFinal(poses, opciones = {}) {
  const est = armarBase(poses, opciones, true);
  est.fase = 'reposo';
  est.reposo = true;
  est.pila = false;
  est.original = 0;
  est.comp = 1;
  return est;
}

// ---------- Entrada y vuelo de piezas ----------

function estadoEntrada(t, poses, opciones) {
  const movil = Boolean(opciones.movil);
  const est = armarBase(poses, opciones, false);
  est.fase = t < ENTRADA_FIN ? 'entrada' : 'piezas';

  for (const cfg of ENTRADA) {
    const u = (t - cfg.demora) / cfg.duracion;
    const pl = est.planos[cfg.plano];
    if (u <= 0) {
      pl.x = cfg.signo * ENTRADA_X;
      pl.y = ENTRADA_Y;
      pl.s = 1;
      pl.o = 0;
    } else if (u >= 1) {
      pl.x = 0;
      pl.y = 0;
      pl.s = 1;
      pl.o = 1;
    } else {
      const e = EASE_OUT(u);
      pl.x = cfg.signo * ENTRADA_X * (1 - e);
      pl.y = ENTRADA_Y * (1 - e);
      pl.s = 1;
      pl.o = e;
    }
    // Cada recuadro con su nombre y su línea aparecen con su plano: misma
    // opacidad ease-out y la línea crece desde el recuadro hasta el plano.
    const capa = PLANO_A_CAPA[cfg.plano];
    if (capa) est.capas[capa] = { o: pl.o, guia: pl.o };
  }

  const config = movil ? VUELO_MOVIL : VUELO;
  for (const p of PIEZAS) {
    const cfg = config[p];
    const q = est.piezas[p];
    const h = poses.home[p];
    if (!cfg) {
      // No se mueve: queda en su caja (en celular llega con la placa).
      q.x = h.x; q.y = h.y; q.s = h.s; q.r = h.r; q.o = 1;
      q.casa = 1; q.suelta = 0; q.sombra = 0; q.sombraEscala = 1;
      continue;
    }
    const scat = poses.scattered[p] || h;
    const inicio = PIEZAS_INICIO + cfg.demora;
    const tHover = inicio + cfg.acerca;
    const tFin = tHover + cfg.caida;
    const contacto = tHover + MUELLE.pContacto * cfg.caida;
    const tieneSuelta = SUELTAS.has(p);
    q.nueva = 0;
    q.nx = 0; q.ny = 0; q.ns = 1; q.nr = 0;
    q.sx = 0; q.sy = 0; q.ss = 1; q.sr = 0;

    if (t < inicio) {
      q.x = scat.x; q.y = scat.y; q.s = scat.s; q.r = scat.r; q.o = 0;
      q.casa = tieneSuelta ? 0 : 1;
      q.suelta = tieneSuelta ? 1 : 0;
      q.sombra = 1;
      q.sombraEscala = 1;
    } else if (t < tHover) {
      const e = EASE_OUT((t - inicio) / cfg.acerca);
      const hy = h.y - HOVER_LIFT;
      q.x = scat.x + (h.x - scat.x) * e;
      q.y = arcoY(scat.y, hy, e, ARCO);
      q.s = scat.s + (h.s - scat.s) * e;
      q.r = scat.r + (h.r - scat.r) * e;
      q.o = EASE_OUT(clamp01((t - inicio) / 180));
      q.casa = tieneSuelta ? 0 : 1;
      q.suelta = tieneSuelta ? 1 : 0;
      q.sombra = 1;
      q.sombraEscala = 1;
    } else {
      if (t < tFin) {
        const pd = (t - tHover) / cfg.caida;
        const cae = clamp01(pd / MUELLE.pContacto);
        q.y = h.y + caidaY(HOVER_LIFT, pd);
        q.sombra = 1 - suave(cae);
        q.sombraEscala = 1 - 0.12 * suave(cae);
      } else {
        q.y = h.y;
        q.sombra = 0;
        q.sombraEscala = 1;
      }
      q.x = h.x; q.s = h.s; q.r = h.r; q.o = 1;
      if (tieneSuelta) {
        q.suelta = 1;
        q.casa = t < contacto ? 0 : suave(clamp01((t - contacto) / 80));
        if (t >= contacto + 80) q.suelta = 1 - suave(clamp01((t - contacto - 80) / 80));
      } else {
        q.casa = 1;
        q.suelta = 0;
      }
    }
  }

  let dip = 0;
  for (const p of ['foto', 'boton']) {
    const cfg = config[p];
    if (!cfg) continue;
    const c = PIEZAS_INICIO + cfg.demora + cfg.acerca + MUELLE.pContacto * cfg.caida;
    dip = Math.max(dip, dipEn(t - c));
  }
  est.planos.placa.y += dip;
  return est;
}

// ---------- Descanso: retención armada sobre el arte original ----------

function estadoArmado(h, poses, opciones) {
  const est = armarBase(poses, opciones, false);
  est.fase = 'armado';
  const w = suave(clamp01(h / CRUCE));
  est.original = w;
  est.comp = 1 - w;
  return est;
}

// ---------- Cambio de foto ----------

function estadoCambio(c, poses, opciones) {
  const est = armarBase(poses, opciones, false);
  est.fase = 'cambio';
  const enContactoFoto = c >= CONTACTO_CAMBIO - 1e-6;
  est.fotoNueva = enContactoFoto;
  const w = suave(clamp01(c / CRUCE));
  est.original = 1 - w;
  est.comp = w;

  const q = est.piezas.foto;
  const m2 = poses.fotoSuelta || { x: 22, y: -11, s: 0.85, r: 3 };
  const contacto = CONTACTO_CAMBIO;

  if (c < CAMBIO.cruceFin) {
    // Foto original intacta en la caja.
  } else if (c < CAMBIO.viejaSaleIni) {
    // Vieja foto: se levanta recta y deriva a su pose M2 (22, -11, .85, 3).
    const eCasa = suave(clamp01((c - 300) / 120));
    const eLev = EASE_OUT(clamp01((c - CAMBIO.cruceFin) / 220));
    const eViaje = c <= CAMBIO.levantaFin ? 0 : EASE_IN_OUT(clamp01((c - CAMBIO.levantaFin) / 420));
    const yLev = -4.2 * eLev;
    q.casa = 1 - eCasa;
    q.suelta = suave(clamp01((c - CAMBIO.cruceFin) / 120)) * (1 - 0.3 * eViaje);
    q.sx = 0 + (m2.x - 0) * eViaje;
    q.sy = yLev + (m2.y - yLev) * eViaje;
    q.ss = 1 + (m2.s - 1) * eViaje;
    q.sr = 0 + m2.r * eViaje;
    q.sombra = q.suelta;
    q.sombraEscala = 1;

    // Nueva foto: aparece con su corte suelto (sin la sombra horneada de la
    // placa), baja al punto de espera y cae con el muelle. Su sombra propia
    // sigue nx/ny, aparece con ella y se apaga/encoge hasta el contacto, donde
    // cruza a su corte de casa igual que las demás piezas.
    const eAparece = EASE_OUT(clamp01((c - CAMBIO.nuevaApareceIni) / 160));
    q.nuevaSuelta = eAparece;
    if (c < CAMBIO.nuevaApareceIni) {
      q.nx = 0; q.ny = -9; q.ns = 1; q.nr = 0;
      q.nueva = 0;
      q.sombraNueva = 0;
      q.sombraNuevaEscala = 1;
    } else if (c < CAMBIO.nuevaAcercaFin) {
      const e = EASE_OUT((c - CAMBIO.nuevaApareceIni) / 420);
      q.nx = 0;
      q.ny = -9 + (-HOVER_LIFT + 9) * e;
      q.ns = 1;
      q.nr = 0;
      q.nueva = 0;
      q.sombraNueva = eAparece;
      q.sombraNuevaEscala = 1;
    } else if (c < CAMBIO.nuevaFin) {
      const pd = (c - CAMBIO.nuevaAcercaFin) / CAMBIO.nuevaCaidaDur;
      q.nx = 0;
      q.ny = caidaY(HOVER_LIFT, pd);
      q.ns = 1;
      q.nr = 0;
      if (c < contacto) {
        q.nueva = 0;
        const cae = clamp01((c - CAMBIO.nuevaAcercaFin) / (MUELLE.pContacto * CAMBIO.nuevaCaidaDur));
        q.sombraNueva = eAparece * (1 - suave(cae));
        q.sombraNuevaEscala = 1 - 0.12 * suave(cae);
      } else {
        q.nueva = suave(clamp01((c - contacto) / 80));
        q.sombraNueva = 0;
        q.sombraNuevaEscala = 1;
        if (c >= contacto + 80) q.nuevaSuelta = 1 - suave(clamp01((c - contacto - 80) / 80));
      }
    } else {
      q.nx = 0; q.ny = 0; q.ns = 1; q.nr = 0;
      q.nueva = suave(clamp01((c - contacto) / 80));
      q.sombraNueva = 0;
      q.sombraNuevaEscala = 1;
      if (c >= contacto + 80) q.nuevaSuelta = 1 - suave(clamp01((c - contacto - 80) / 80));
    }
  } else {
    // La vieja se va: se apaga y se achica un poco; la nueva queda en la caja.
    const u = EASE_OUT(clamp01((c - CAMBIO.viejaSaleIni) / 320));
    q.casa = 0;
    q.suelta = 0.7 * (1 - u);
    q.sombra = 0.7 * (1 - u);
    q.sx = m2.x + 2 * u;
    q.sy = m2.y - 2 * u;
    q.ss = m2.s * (1 - 0.08 * u);
    q.sr = m2.r + 1.5 * u;
    q.nueva = 1;
    q.nuevaSuelta = 0;
    q.sombraNueva = 0;
    q.sombraNuevaEscala = 1;
    q.nx = 0; q.ny = 0; q.ns = 1; q.nr = 0;
  }

  // Contorno + guía (quad) y chip «Foto nueva».
  const eQuad = EASE_OUT(clamp01((c - contacto) / 220));
  const eQuadOut = EASE_OUT(clamp01((c - CAMBIO.viejaSaleIni) / 260));
  est.quad = clamp01(eQuad * (1 - eQuadOut));
  const eChip = EASE_OUT(clamp01((c - contacto) / 200));
  const eChipOut = EASE_OUT(clamp01((c - CAMBIO.viejaSaleIni) / 260));
  est.chip.o = clamp01(eChip * (1 - eChipOut));
  est.chip.s = 0.94 + 0.06 * eChip - 0.04 * eChipOut;

  est.planos.placa.y += dipEn(c - contacto);
  return est;
}

// ---------- Mensaje: «Ver destinos» → tarjetas → consulta por el Lago ----------

function estadoMensaje(m, poses, opciones) {
  const movil = Boolean(opciones.movil);
  const est = armarBase(poses, opciones, true);
  est.fase = 'mensaje';

  // Pulsación del botón (misma pose M3 y mismos tiempos que antes).
  const press = EASE_OUT(clamp01(m / MENSAJE.pulsoFin))
    * (1 - EASE_OUT(clamp01((m - MENSAJE.sueltaIni) / (MENSAJE.sueltaFin - MENSAJE.sueltaIni))));
  const b = est.piezas.boton;
  b.y += 0.5 * press;
  b.s *= 1 - 0.04 * press;
  b.tenue = press;
  est.planos.placa.y += dipEn(m);

  // Las tres tarjetas destino levantan con el levante de piezas ya aprobado
  // (mismo curvaLevante): Montaña y Bosque vuelven a asentarse; Lago queda
  // arriba (3.8 % del lienzo) hasta que la tarjeta de mensaje termina.
  const paso = movil ? 0 : MENSAJE.tarjetasPaso;
  const tarjetas = [['tarjeta-montana', 0], ['tarjeta-lago', 1], ['tarjeta-bosque', 2]];
  for (const [p, i] of tarjetas) {
    const inicio = MENSAJE.tarjetasIni + i * paso;
    const caidaInicio = p === 'tarjeta-lago' ? MENSAJE.lagoCaidaIni : undefined;
    asignarPieza(est.piezas[p], curvaLevante(m, inicio, poses, p, true, caidaInicio));
  }

  // Tarjeta de mensaje: mismo movimiento que antes (translate + escala desde
  // .9 + opacidad) desde el origen medido (centro de la tarjeta Lago levantada).
  const d = deltaTarjeta(opciones);
  const card = est.mensaje;
  if (m < MENSAJE.tarjetaEntraIni) {
    card.o = 0; card.x = d.x; card.y = d.y; card.s = 0.9;
  } else if (m < MENSAJE.tarjetaEntraFin) {
    const e = EASE_OUT((m - MENSAJE.tarjetaEntraIni) / (MENSAJE.tarjetaEntraFin - MENSAJE.tarjetaEntraIni));
    card.o = EASE_OUT(clamp01((m - MENSAJE.tarjetaEntraIni) / 260));
    card.x = d.x * (1 - e);
    card.y = d.y * (1 - e);
    card.s = 0.9 + 0.1 * e;
  } else if (m < MENSAJE.tarjetaSaleIni) {
    card.o = 1; card.x = 0; card.y = 0; card.s = 1;
  } else if (m < MENSAJE.tarjetaSaleFin) {
    const e = EASE_OUT((m - MENSAJE.tarjetaSaleIni) / (MENSAJE.tarjetaSaleFin - MENSAJE.tarjetaSaleIni));
    card.o = 1 - e;
    card.x = d.x * 0.25 * e;
    card.y = d.y * 0.25 * e;
    card.s = 1 - 0.04 * e;
  } else {
    card.o = 0; card.x = d.x * 0.25; card.y = d.y * 0.25; card.s = 0.96;
  }
  return est;
}

// ---------- Estado puro en el tiempo t (ms) de la pasada única ----------

export function estadoEn(t, poses, opciones = {}) {
  const tiempo = Number(t);
  if (!Number.isFinite(tiempo) || tiempo >= TIEMPOS.finCiclo) return estadoFinal(poses, opciones);
  if (tiempo <= 0) return estadoEntrada(0, poses, opciones);
  if (tiempo < TIEMPOS.armado) return estadoEntrada(tiempo, poses, opciones);
  if (tiempo < TIEMPOS.cambio) return estadoArmado(tiempo - TIEMPOS.armado, poses, opciones);
  if (tiempo < TIEMPOS.mensaje) return estadoCambio(tiempo - TIEMPOS.cambio, poses, opciones);
  return estadoMensaje(tiempo - TIEMPOS.mensaje, poses, opciones);
}

// ---------- Pila de capas (misma cuenta que stackPose de view.js) ----------

export function stackPose(original, from, to, progress, selected) {
  const separation = Math.sin(Math.PI * progress) ** 2;
  const arrive = progress * progress * (3 - 2 * progress);
  return {
    x: (selected ? 1 : -1) * EXTRACTION_X * separation,
    y: (from + (to - from) * arrive - original) * SLOT_STEP
      + EXTRACTION_Y * separation * (selected ? -1 : 0.5),
    scale: 1 - (1 - CLEARANCE_SCALE) * separation,
  };
}

// ---------- Selección de capa ----------

export function estadoObjetivoCapa(poses, destino, opciones = {}) {
  const fotoNueva = Boolean(opciones && opciones.fotoNueva);
  const est = armarBase(poses, opciones, fotoNueva);
  const plano = CAPA_A_PLANO[destino] || 'placa';
  const orden = [plano, ...ORDEN_BASE.filter((p) => p !== plano)];
  est.fase = 'capa';
  est.reposo = true;
  est.pila = true;
  est.capa = destino;
  est.orden = orden;
  est.z = zDeOrden(orden);
  est.original = 0;
  est.comp = 1;
  for (const p of PLANOS) {
    const q = est.planos[p];
    q.x = 0;
    q.y = (orden.indexOf(p) - INDICE_ORIGINAL[p]) * SLOT_STEP;
    q.s = 1;
    q.o = 1;
  }
  return est;
}

function igualEstadoNumerico(a, b) {
  for (const p of PLANOS) {
    const x = a.planos[p];
    const y = b.planos[p];
    if (!cerca(x.x, y.x) || !cerca(x.y, y.y) || !cerca(x.s, y.s) || !cerca(x.o, y.o)) return false;
  }
  if (!cerca(a.original, b.original) || !cerca(a.comp, b.comp)) return false;
  for (const p of PIEZAS) {
    const x = a.piezas[p];
    const y = b.piezas[p];
    for (const k of CAMPOS_PIEZA) if (!cerca(x[k], y[k])) return false;
  }
  if (!cerca(a.quad, b.quad)) return false;
  if (!cerca(a.chip.o, b.chip.o) || !cerca(a.chip.s, b.chip.s)) return false;
  if (!cerca(a.mensaje.o, b.mensaje.o) || !cerca(a.mensaje.x, b.mensaje.x)
    || !cerca(a.mensaje.y, b.mensaje.y) || !cerca(a.mensaje.s, b.mensaje.s)) return false;
  return true;
}

function opcionesFoto(inicio, opciones) {
  return { ...opciones, fotoNueva: inicio && inicio.fotoNueva === true };
}

export function duracionCapa(inicio, poses, destino, opciones = {}) {
  const movil = Boolean(opciones.movil);
  const objetivo = estadoObjetivoCapa(poses, destino, opcionesFoto(inicio, opciones));
  const cambiaOrden = inicio.orden.join('|') !== objetivo.orden.join('|');
  const retrasoPila = inicio.original > 0.001 ? CRUCE_PILA : 0;
  const base = retrasoPila + (cambiaOrden ? 450 : 0);
  if (destino === 'diseno') {
    let maxIdx = 0;
    for (const p of PIEZAS) {
      const i = indiceLevante(p, movil);
      if (i !== null && i > maxIdx) maxIdx = i;
    }
    return Math.max(
      retrasoPila + (cambiaOrden ? STACK_DURACION : 0),
      OTROS_DURACION,
      SALIDA_DURACION,
      base + maxIdx * LEVANTAR_PASO + LEVANTAR_DUR + LEVANTAR_PAUSA + LEVANTAR_CAIDA,
    );
  }
  if (!cambiaOrden && igualEstadoNumerico(inicio, objetivo)) return 0;
  return Math.max(
    cambiaOrden ? retrasoPila + STACK_DURACION : PLANOS_RESOLVER,
    OTROS_DURACION,
    SALIDA_DURACION,
    CRUCE_PILA,
  );
}

// Levante y reasiento de una pieza con el movimiento aprobado:
// levante 300 ms ease-out, pausa 120 ms y caída con muelle 380 ms. `caidaInicio`
// permite sostener la pieza arriba (tarjeta Lago en el mensaje) antes de soltarla.
// `fotoNueva`: la foto vigente es la nueva (se levanta y reasienta la nueva).
function curvaLevante(t, inicio, poses, p, fotoNueva, caidaInicio) {
  const h = piezaHomeFoto(poses, p, fotoNueva);
  const res = {
    x: h.x, y: h.y, s: h.s, r: h.r, o: 1,
    casa: h.casa, suelta: 0, nueva: h.nueva, nuevaSuelta: 0,
    sombra: 0, sombraNueva: 0, sombraEscala: 1, sombraNuevaEscala: 1, tenue: 0,
    sx: 0, sy: 0, ss: 1, sr: 0,
    nx: 0, ny: 0, ns: 1, nr: 0,
  };
  const rel = t - inicio;
  if (rel <= 0) return res;
  const esFoto = p === 'foto';
  const tieneSuelta = SUELTAS.has(p);
  const inicioCaida = caidaInicio === undefined ? inicio + LEVANTAR_DUR + LEVANTAR_PAUSA : caidaInicio;
  if (rel < LEVANTAR_DUR) {
    const e = EASE_OUT(rel / LEVANTAR_DUR);
    res.y = h.y - LEVANTAR * e;
    res.sombra = EASE_OUT(clamp01(rel / 180));
    if (esFoto) {
      if (fotoNueva) {
        // La foto nueva flota con su corte suelto y su sombra propia.
        res.casa = 0; res.suelta = 0; res.sombra = 0;
        res.nuevaSuelta = suave(clamp01(rel / 160));
        res.nueva = 1 - suave(clamp01((rel - 100) / 160));
        res.sombraNueva = EASE_OUT(clamp01(rel / 180));
        res.sombraNuevaEscala = 1;
      } else {
        res.suelta = suave(clamp01(rel / 120));
        res.casa = 1 - suave(clamp01((rel - 80) / 120));
        res.nueva = 0; res.nuevaSuelta = 0;
        res.sombraNueva = 0; res.sombraNuevaEscala = 1;
      }
    } else if (tieneSuelta) {
      res.suelta = suave(clamp01(rel / 160));
      res.casa = 1 - suave(clamp01((rel - 100) / 160));
    } else {
      res.casa = 1;
      res.suelta = 0;
    }
    return res;
  }
  if (t < inicioCaida) {
    res.y = h.y - LEVANTAR;
    res.sombra = 1;
    if (esFoto) {
      if (fotoNueva) {
        res.casa = 0; res.suelta = 0; res.sombra = 0;
        res.nueva = 0; res.nuevaSuelta = 1;
        res.sombraNueva = 1; res.sombraNuevaEscala = 1;
      } else {
        res.casa = 0; res.suelta = 1; res.nueva = 0; res.nuevaSuelta = 0;
        res.sombraNueva = 0; res.sombraNuevaEscala = 1;
      }
    } else if (tieneSuelta) {
      res.casa = 0; res.suelta = 1;
    } else {
      res.casa = 1; res.suelta = 0;
    }
    return res;
  }
  const relCaida = t - inicioCaida;
  if (relCaida < LEVANTAR_CAIDA) {
    const pd = relCaida / LEVANTAR_CAIDA;
    const contacto = MUELLE.pContacto * LEVANTAR_CAIDA;
    res.y = h.y - LEVANTAR * fMuelle(pd);
    const cae = clamp01(relCaida / contacto);
    res.sombra = 1 - suave(cae);
    res.sombraEscala = 1 - 0.12 * suave(cae);
    if (esFoto && fotoNueva) {
      // Sombra propia de la nueva; cruce suelta→casa en el contacto.
      res.casa = 0; res.suelta = 0; res.sombra = 0;
      res.sombraNueva = 1 - suave(cae);
      res.sombraNuevaEscala = relCaida >= contacto ? 1 : 1 - 0.12 * suave(cae);
      if (relCaida < contacto) {
        res.nueva = 0; res.nuevaSuelta = 1;
      } else {
        res.nueva = suave(clamp01((relCaida - contacto) / 80));
        res.nuevaSuelta = 1;
        if (relCaida >= contacto + 80) res.nuevaSuelta = 1 - suave(clamp01((relCaida - contacto - 80) / 80));
      }
      return res;
    }
    if (esFoto) {
      res.nueva = 0; res.nuevaSuelta = 0; res.sombraNueva = 0; res.sombraNuevaEscala = 1;
    }
    if (relCaida < contacto) {
      if (esFoto) {
        res.casa = 0; res.suelta = 1;
      } else if (tieneSuelta) {
        res.casa = 0; res.suelta = 1;
      } else {
        res.casa = 1; res.suelta = 0;
      }
    } else if (esFoto || tieneSuelta) {
      res.casa = suave(clamp01((relCaida - contacto) / 80));
      res.suelta = 1;
      if (relCaida >= contacto + 80) res.suelta = 1 - suave(clamp01((relCaida - contacto - 80) / 80));
      if (esFoto) res.nueva = 0;
    } else {
      res.casa = 1;
      res.suelta = 0;
    }
    return res;
  }
  return res;
}

// Estado puro de la transición de selección. `inicio` es una instantánea
// completa (del ciclo o de otra transición): se puede interrumpir en cualquier
// instante sin saltos porque el desvío muestreado se corrige y decae. La foto
// vigente (original antes del contacto, nueva desde el contacto) no retrocede.
export function estadoCapa(ms, inicio, poses, destino, opciones = {}) {
  const movil = Boolean(opciones.movil);
  const fotoNueva = inicio && inicio.fotoNueva === true;
  const o = { ...opciones, fotoNueva };
  const duracion = duracionCapa(inicio, poses, destino, o);
  const objetivo = estadoObjetivoCapa(poses, destino, o);
  const tiempo = Math.max(0, Number(ms) || 0);
  if (tiempo >= duracion) return { ...objetivo, reposo: true };

  const cambiaOrden = inicio.orden.join('|') !== objetivo.orden.join('|');
  const retrasoPila = inicio.original > 0.001 ? CRUCE_PILA : 0;
  const pPila = cambiaOrden ? clamp01((tiempo - retrasoPila) / STACK_DURACION) : 1;
  const ordenActual = cambiaOrden ? (pPila >= 0.5 ? objetivo.orden : inicio.orden) : objetivo.orden;

  const est = armarBase(poses, o, fotoNueva);
  est.fase = 'capa';
  est.reposo = false;
  est.pila = true;
  est.capa = destino;
  est.orden = ordenActual;
  est.z = zDeOrden(ordenActual);

  const kCruce = EASE_OUT(clamp01(tiempo / CRUCE_PILA));
  est.original = inicio.original * (1 - kCruce);
  est.comp = inicio.comp + (1 - inicio.comp) * kCruce;
  const kCapas = EASE_OUT(clamp01(tiempo / PLANOS_OP_DURACION));
  const capasInicio = inicio.capas || capasBase();
  for (const c of CAPAS) {
    const from = capasInicio[c] || { o: 1, guia: 1 };
    est.capas[c] = { o: lerp(from.o, 1, kCapas), guia: lerp(from.guia, 1, kCapas) };
  }

  const corr = 1 - EASE_OUT(clamp01(tiempo / LEVANTAR_ALIVIO));
  for (const plano of PLANOS) {
    const from = inicio.planos[plano];
    const target = objetivo.planos[plano];
    const q = est.planos[plano];
    if (cambiaOrden) {
      const fromSlot = inicio.orden.indexOf(plano);
      const toSlot = objetivo.orden.indexOf(plano);
      const esSel = plano === CAPA_A_PLANO[destino];
      const orig = INDICE_ORIGINAL[plano];
      const enPila = stackPose(orig, fromSlot, toSlot, pPila, esSel);
      const base0 = stackPose(orig, fromSlot, toSlot, 0, esSel);
      q.x = enPila.x + (from.x - base0.x) * corr;
      q.y = enPila.y + (from.y - base0.y) * corr;
      q.s = enPila.scale + (from.s - base0.scale) * corr;
    } else {
      const kPl = EASE_OUT(clamp01(tiempo / PLANOS_RESOLVER));
      q.x = lerp(from.x, target.x, kPl);
      q.y = lerp(from.y, target.y, kPl);
      q.s = lerp(from.s, target.s, kPl);
    }
    q.o = from.o + (1 - from.o) * EASE_OUT(clamp01(tiempo / PLANOS_OP_DURACION));
  }

  const base = retrasoPila + (cambiaOrden ? 450 : 0);
  for (const p of PIEZAS) {
    const from = inicio.piezas[p];
    const h = piezaHomeFoto(poses, p, fotoNueva);
    const q = est.piezas[p];
    const idx = indiceLevante(p, movil);
    const levanta = destino === 'diseno' && idx !== null;
    if (levanta) {
      const lev = curvaLevante(tiempo, base + idx * LEVANTAR_PASO, poses, p, fotoNueva);
      q.x = h.x + (from.x - h.x) * corr;
      q.y = lev.y + (from.y - h.y) * corr;
      q.s = h.s + (from.s - h.s) * corr;
      q.r = h.r + (from.r - h.r) * corr;
      q.o = clamp01(1 + (from.o - 1) * corr);
      q.casa = clamp01(lev.casa + (from.casa - h.casa) * corr);
      q.suelta = clamp01(lev.suelta + (from.suelta - h.suelta) * corr);
      q.nueva = clamp01(lev.nueva + (from.nueva - h.nueva) * corr);
      q.nuevaSuelta = clamp01(lev.nuevaSuelta + (from.nuevaSuelta - h.nuevaSuelta) * corr);
      q.sombra = clamp01(lev.sombra + (from.sombra - h.sombra) * corr);
      q.sombraNueva = clamp01(lev.sombraNueva + (from.sombraNueva - h.sombraNueva) * corr);
      q.sombraEscala = lev.sombraEscala + (from.sombraEscala - h.sombraEscala) * corr;
      q.sombraNuevaEscala = lev.sombraNuevaEscala + (from.sombraNuevaEscala - h.sombraNuevaEscala) * corr;
      q.tenue = clamp01(lev.tenue + (from.tenue - h.tenue) * corr);
      q.sx = h.sx + (from.sx - h.sx) * corr;
      q.sy = h.sy + (from.sy - h.sy) * corr;
      q.ss = h.ss + (from.ss - h.ss) * corr;
      q.sr = h.sr + (from.sr - h.sr) * corr;
      q.nx = h.nx + (from.nx - h.nx) * corr;
      q.ny = h.ny + (from.ny - h.ny) * corr;
      q.ns = h.ns + (from.ns - h.ns) * corr;
      q.nr = h.nr + (from.nr - h.nr) * corr;
    } else {
      const e = EASE_OUT(clamp01(tiempo / OTROS_DURACION));
      const ev = EASE_OUT(clamp01(tiempo / 260));
      q.x = lerp(from.x, h.x, e);
      q.y = lerp(from.y, h.y, e);
      q.s = lerp(from.s, h.s, e);
      q.r = lerp(from.r, h.r, e);
      q.o = clamp01(lerp(from.o, 1, e));
      q.casa = clamp01(lerp(from.casa, h.casa, ev));
      q.suelta = clamp01(lerp(from.suelta, h.suelta, ev));
      q.nueva = clamp01(lerp(from.nueva, h.nueva, ev));
      q.nuevaSuelta = clamp01(lerp(from.nuevaSuelta, h.nuevaSuelta, ev));
      q.sombra = clamp01(lerp(from.sombra, h.sombra, ev));
      q.sombraNueva = clamp01(lerp(from.sombraNueva, h.sombraNueva, ev));
      q.sombraEscala = lerp(from.sombraEscala, h.sombraEscala, ev);
      q.sombraNuevaEscala = lerp(from.sombraNuevaEscala, h.sombraNuevaEscala, ev);
      q.tenue = clamp01(lerp(from.tenue, h.tenue, ev));
      q.sx = lerp(from.sx, h.sx, ev);
      q.sy = lerp(from.sy, h.sy, ev);
      q.ss = lerp(from.ss, h.ss, ev);
      q.sr = lerp(from.sr, h.sr, ev);
      q.nx = lerp(from.nx, h.nx, ev);
      q.ny = lerp(from.ny, h.ny, ev);
      q.ns = lerp(from.ns, h.ns, ev);
      q.nr = lerp(from.nr, h.nr, ev);
    }
  }

  // Todo lo que estaba abierto se resuelve: tarjeta y chip salen, contorno se apaga.
  const kSal = EASE_OUT(clamp01(tiempo / SALIDA_DURACION));
  const d = deltaTarjeta(o);
  est.quad = inicio.quad * (1 - kSal);
  est.chip.o = inicio.chip.o * (1 - kSal);
  est.chip.s = inicio.chip.s + (inicio.chip.s * 0.96 - inicio.chip.s) * kSal;
  est.mensaje.o = inicio.mensaje.o * (1 - kSal);
  est.mensaje.x = inicio.mensaje.x + d.x * 0.15 * kSal;
  est.mensaje.y = inicio.mensaje.y + d.y * 0.15 * kSal;
  est.mensaje.s = inicio.mensaje.s + (inicio.mensaje.s * 0.96 - inicio.mensaje.s) * kSal;
  return est;
}

// Reanudar: restaura el orden de la pila con suavidad y deja la composición
// armada con la foto vigente; el renderer salta después al compás que
// corresponde (descanso, mensaje o reposo final).
export function estadoRetorno(ms, inicio, poses, opciones = {}) {
  const tiempo = Math.max(0, Number(ms) || 0);
  const fotoNueva = inicio && inicio.fotoNueva === true;
  const objetivo = armarBase(poses, opciones, fotoNueva);
  objetivo.fase = 'retorno';
  objetivo.reposo = true;
  objetivo.pila = true;
  if (tiempo >= DURACION_RETORNO) {
    objetivo.pila = false;
    return objetivo;
  }
  const est = armarBase(poses, opciones, fotoNueva);
  est.fase = 'retorno';
  est.reposo = false;
  est.pila = true;

  const kCruce = EASE_OUT(clamp01(tiempo / 180));
  est.original = inicio.original * (1 - kCruce);
  est.comp = inicio.comp + (1 - inicio.comp) * kCruce;
  const capasInicio = inicio.capas || capasBase();
  for (const c of CAPAS) {
    const from = capasInicio[c] || { o: 1, guia: 1 };
    est.capas[c] = { o: lerp(from.o, 1, kCruce), guia: lerp(from.guia, 1, kCruce) };
  }
  est.orden = tiempo >= 450 ? ORDEN_BASE.slice() : (inicio.orden ? inicio.orden.slice() : ORDEN_BASE.slice());
  est.z = zDeOrden(est.orden);

  const kPl = EASE_OUT(clamp01(tiempo / DURACION_RETORNO));
  for (const p of PLANOS) {
    const from = inicio.planos[p];
    const to = objetivo.planos[p];
    const q = est.planos[p];
    q.x = lerp(from.x, to.x, kPl);
    q.y = lerp(from.y, to.y, kPl);
    q.s = lerp(from.s, to.s, kPl);
    q.o = lerp(from.o, to.o, kPl);
  }

  const e = EASE_OUT(clamp01(tiempo / OTROS_DURACION));
  const ev = EASE_OUT(clamp01(tiempo / 260));
  for (const p of PIEZAS) {
    const from = inicio.piezas[p];
    const h = objetivo.piezas[p];
    const q = est.piezas[p];
    q.x = lerp(from.x, h.x, e);
    q.y = lerp(from.y, h.y, e);
    q.s = lerp(from.s, h.s, e);
    q.r = lerp(from.r, h.r, e);
    q.o = clamp01(lerp(from.o, 1, e));
    q.casa = clamp01(lerp(from.casa, h.casa, ev));
    q.suelta = clamp01(lerp(from.suelta, h.suelta, ev));
    q.nueva = clamp01(lerp(from.nueva, h.nueva, ev));
    q.nuevaSuelta = clamp01(lerp(from.nuevaSuelta, h.nuevaSuelta, ev));
    q.sombra = clamp01(lerp(from.sombra, h.sombra, ev));
    q.sombraNueva = clamp01(lerp(from.sombraNueva, h.sombraNueva, ev));
    q.sombraEscala = lerp(from.sombraEscala, h.sombraEscala, ev);
    q.sombraNuevaEscala = lerp(from.sombraNuevaEscala, h.sombraNuevaEscala, ev);
    q.tenue = clamp01(lerp(from.tenue, h.tenue, ev));
    q.sx = lerp(from.sx, h.sx, ev);
    q.sy = lerp(from.sy, h.sy, ev);
    q.ss = lerp(from.ss, h.ss, ev);
    q.sr = lerp(from.sr, h.sr, ev);
    q.nx = lerp(from.nx, h.nx, ev);
    q.ny = lerp(from.ny, h.ny, ev);
    q.ns = lerp(from.ns, h.ns, ev);
    q.nr = lerp(from.nr, h.nr, ev);
  }

  const kSal = EASE_OUT(clamp01(tiempo / SALIDA_DURACION));
  const d = deltaTarjeta(opciones);
  est.quad = inicio.quad * (1 - kSal);
  est.chip.o = inicio.chip.o * (1 - kSal);
  est.chip.s = inicio.chip.s + (inicio.chip.s * 0.96 - inicio.chip.s) * kSal;
  est.mensaje.o = inicio.mensaje.o * (1 - kSal);
  est.mensaje.x = inicio.mensaje.x + d.x * 0.15 * kSal;
  est.mensaje.y = inicio.mensaje.y + d.y * 0.15 * kSal;
  est.mensaje.s = inicio.mensaje.s + (inicio.mensaje.s * 0.96 - inicio.mensaje.s) * kSal;
  return est;
}

// Compás desde el que sigue la pasada al reanudar tras elegir una capa:
// antes del contacto de la foto nueva → descanso; desde el contacto → mensaje;
// si el mensaje ya se mostró → reposo final (y se oculta el botón).
export function reanudarEn(fotoNueva, tiempoBase) {
  if (!fotoNueva) return { beat: TIEMPOS.armado, fin: false };
  if (Number(tiempoBase) < TIEMPOS.mensaje) return { beat: TIEMPOS.mensaje, fin: false };
  return { beat: DURACION_CICLO, fin: true };
}

// Fundido previo al arranque de la pasada (espera de imágenes / vuelta de
// movimiento reducido): del arte completo en reposo al vacío de t = 0.
export function estadoArranque(ms, poses, opciones = {}) {
  const tiempo = Math.max(0, Number(ms) || 0);
  const est = estadoReposo(poses, opciones);
  est.fase = 'arranque';
  est.reposo = false;
  if (tiempo >= DURACION_ARRANQUE) {
    est.original = 0;
    est.comp = 0;
    est.planos.estructura.o = 0;
    est.planos.contenido.o = 0;
    est.capas.estructura = { o: 0, guia: 0 };
    est.capas.contenido = { o: 0, guia: 0 };
    est.capas.diseno = { o: 0, guia: 0 };
    return est;
  }
  const apaga = 1 - EASE_OUT(clamp01(tiempo / 320));
  est.original = 1 - EASE_OUT(clamp01(tiempo / 160));
  est.comp = apaga;
  est.planos.estructura.o = apaga;
  est.planos.contenido.o = apaga;
  est.capas.estructura = { o: apaga, guia: apaga };
  est.capas.contenido = { o: apaga, guia: apaga };
  est.capas.diseno = { o: apaga, guia: apaga };
  return est;
}

// Opacidad efectiva de cada plano: solo la placa (y las piezas, que llevan su
// propio factor) se ocultan al cruzar al arte original; Estructura y Contenido
// quedan siempre a plena opacidad desde el fin de la entrada.
export function opacidadVisiblePlano(estado, plano) {
  if (!estado || !estado.planos || !estado.planos[plano]) return 0;
  const q = estado.planos[plano];
  return clamp01(q.o * (plano === 'placa' ? estado.comp : 1));
}

// Cuadro quieto: todo en su caja, sin overlays y con el cruce original ↔
// composición ya resuelto (0/1). Es cuando se permite el levante por hover.
export function esEstadoQuieto(estado, poses, opciones = {}) {
  if (!estado) return false;
  const enCruce = (cerca(estado.comp, 1) && cerca(estado.original, 0))
    || (cerca(estado.comp, 0) && cerca(estado.original, 1));
  if (!enCruce) return false;
  for (const plano of PLANOS) {
    const q = estado.planos[plano];
    if (!cerca(q.x, 0) || !cerca(q.y, 0) || !cerca(q.s, 1)) return false;
  }
  for (const p of PIEZAS) {
    const q = estado.piezas[p];
    const h = poses && poses.home && poses.home[p] ? poses.home[p] : { x: 0, y: 0, s: 1, r: 0 };
    if (!cerca(q.x, h.x) || !cerca(q.y, h.y) || !cerca(q.s, h.s) || !cerca(q.r, h.r)) return false;
    if (p === 'foto') {
      const vieja = cerca(q.casa, 1) && cerca(q.nueva, 0);
      const nueva = cerca(q.casa, 0) && cerca(q.nueva, 1);
      if (!vieja && !nueva) return false;
    } else if (!cerca(q.casa, 1) || !cerca(q.nueva, 0)) {
      return false;
    }
    if (!cerca(q.o, 1) || !cerca(q.suelta, 0) || !cerca(q.sombra, 0)
      || !cerca(q.tenue, 0) || !cerca(q.sombraEscala, 1)) return false;
    if (!cerca(q.sx, 0) || !cerca(q.sy, 0) || !cerca(q.ss, 1) || !cerca(q.sr, 0)
      || !cerca(q.nx, 0) || !cerca(q.ny, 0) || !cerca(q.ns, 1) || !cerca(q.nr, 0)) return false;
  }
  if (!cerca(estado.quad, 0) || !cerca(estado.chip.o, 0) || !cerca(estado.mensaje.o, 0)) return false;
  return true;
}

// ==========================================================================
// Navegador
// ==========================================================================

const CLASE_PIEZA = {
  encabezado: 'hero-capas-pieza--encabezado',
  titulo: 'hero-capas-pieza--titulo',
  texto: 'hero-capas-pieza--texto',
  foto: 'hero-capas-pieza--foto',
  boton: 'hero-capas-pieza--boton',
  'tarjeta-montana': 'hero-capas-pieza--tarjeta-montana',
  'tarjeta-lago': 'hero-capas-pieza--tarjeta-lago',
  'tarjeta-bosque': 'hero-capas-pieza--tarjeta-bosque',
};
const CLASE_CAPA = { diseno: 'hero-capas-capa--diseno', contenido: 'hero-capas-capa--contenido', estructura: 'hero-capas-capa--estructura' };
const NOMBRES_CAPA = { diseno: 'Diseño visual', contenido: 'Contenido', estructura: 'Estructura' };
const GUIA_BASE = { placa: 69.8333, contenido: 72.3333, estructura: 75.3333 };
const SOMBRA_DY = 1.852; // 10 px de 540 en cqw
// La sombra es una copia desenfocada y ennegrecida (brightness(0)): su silueta
// es negra plena, así que se multiplica por ~34 % (el drop-shadow original era
// rgb(0 0 0 / 28 %)) para que el borde quede suave y nunca una mancha negra.
const SOMBRA_ALFA = 0.34;
const HIT_GRID = 96;
const HIT_ALFA = 32;

function numeroCss(valor, porDefecto) {
  if (valor == null) return porDefecto;
  const n = Number.parseFloat(String(valor).trim());
  return Number.isFinite(n) ? n : porDefecto;
}

function redondear(n, decimales = 4) {
  const f = 10 ** decimales;
  const r = Math.round(n * f) / f;
  return Object.is(r, -0) ? 0 : r;
}

function opacidadCss(v) {
  const x = clamp01(Number.isFinite(v) ? v : 0);
  return String(redondear(x, 4));
}

function cqwCss(v) {
  return `${redondear(v, 4)}cqw`;
}

function leerMascara(img) {
  const canvas = document.createElement('canvas');
  canvas.width = HIT_GRID;
  canvas.height = HIT_GRID;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const ratio = HIT_GRID / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * ratio;
  const h = img.naturalHeight * ratio;
  try {
    ctx.drawImage(img, (HIT_GRID - w) / 2, (HIT_GRID - h) / 2, w, h);
    return ctx.getImageData(0, 0, HIT_GRID, HIT_GRID).data;
  } catch {
    // Una imagen bloqueada o fallida no debe volver clickeable toda su caja.
    return null;
  }
}

function golpeaImagen(img, mascara, ev) {
  if (!mascara) return false;
  const rect = img.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (ev.clientX < rect.left || ev.clientX >= rect.right || ev.clientY < rect.top || ev.clientY >= rect.bottom) return false;
  const x = Math.floor(((ev.clientX - rect.left) * HIT_GRID) / rect.width);
  const y = Math.floor(((ev.clientY - rect.top) * HIT_GRID) / rect.height);
  return mascara[(y * HIT_GRID + x) * 4 + 3] > HIT_ALFA;
}

function decodificar(imagenes, tiempoMax) {
  const lista = imagenes.map((img) => (img && typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve()));
  return Promise.race([
    Promise.all(lista),
    new Promise((resolver) => window.setTimeout(resolver, tiempoMax)),
  ]);
}

function iniciar() {
  const escenario = document.querySelector('.hero-capas');
  if (!escenario) return;
  const marco = escenario.closest('.hero-capas-marco');
  const capasWrap = document.querySelector('.hero-capas-capas');
  const controles = document.querySelector('.hero-capas-controles');
  const botonPausa = document.querySelector('.hero-capas-pausa');
  const textoPausa = botonPausa ? botonPausa.querySelector('.hero-capas-pausa__texto') : null;
  const anuncio = document.querySelector('[data-anuncio]');
  const originalEl = escenario.querySelector('.hero-capas-original');
  const quadEl = escenario.querySelector('.hero-capas-quad');
  const chipEl = escenario.querySelector('.hero-capas-chip');
  const msgEl = escenario.querySelector('.hero-capas-mensaje');
  const piezasWrap = escenario.querySelector('.hero-capas-piezas');
  const planosEl = {
    estructura: escenario.querySelector('.hero-capas-plano--estructura'),
    contenido: escenario.querySelector('.hero-capas-plano--contenido'),
    placa: escenario.querySelector('.hero-capas-plano--placa'),
  };
  const piezasEl = {};
  const imgs = {};
  for (const p of PIEZAS) {
    const el = escenario.querySelector('.' + CLASE_PIEZA[p]);
    if (!el) return;
    piezasEl[p] = el;
    if (p === 'foto') {
      imgs[p] = {
        casa: el.querySelector('.hero-capas-foto--casa'),
        suelta: el.querySelector('.hero-capas-foto--suelta'),
        nueva: el.querySelector('.hero-capas-foto--nueva'),
        nuevaSuelta: el.querySelector('.hero-capas-foto--nueva-suelta'),
        sombra: el.querySelector('.hero-capas-pieza__sombra'),
        sombraNueva: el.querySelector('.hero-capas-pieza__sombra--nueva'),
        tenue: null,
      };
    } else {
      imgs[p] = {
        casa: el.querySelector('.hero-capas-pieza__casa'),
        suelta: el.querySelector('.hero-capas-pieza__suelta'),
        nueva: null,
        nuevaSuelta: null,
        sombra: el.querySelector('.hero-capas-pieza__sombra'),
        sombraNueva: null,
        tenue: el.querySelector('.hero-capas-pieza__tenue'),
      };
    }
  }
  const botonesCapa = {};
  const guiasCapa = {};
  for (const capa of CAPAS) {
    const btn = capasWrap ? capasWrap.querySelector('.' + CLASE_CAPA[capa]) : null;
    botonesCapa[capa] = btn;
    guiasCapa[capa] = btn ? btn.querySelector('.hero-capas-capa__guia') : null;
  }

  let esMovil = false;
  let tarjetaDelta = { x: 0, y: 0 };
  const opciones = () => ({ movil: esMovil, tarjeta: tarjetaDelta });

  // ---------- Lectura de poses desde la CSS ----------
  function leerPoses() {
    const anterior = escenario.getAttribute('data-pose');
    const resultado = { home: {}, scattered: {} };
    for (const nombre of ['home', 'scattered']) {
      escenario.setAttribute('data-pose', nombre);
      for (const p of PIEZAS) {
        const cs = getComputedStyle(piezasEl[p]);
        resultado[nombre][p] = {
          x: numeroCss(cs.getPropertyValue('--x'), 0),
          y: numeroCss(cs.getPropertyValue('--y'), 0),
          s: numeroCss(cs.getPropertyValue('--s'), 1),
          r: numeroCss(cs.getPropertyValue('--r'), 0),
        };
      }
    }
    escenario.setAttribute('data-pose', 'foto-suelta');
    const csFoto = getComputedStyle(piezasEl.foto);
    resultado.fotoSuelta = {
      x: numeroCss(csFoto.getPropertyValue('--sx'), 0),
      y: numeroCss(csFoto.getPropertyValue('--sy'), 0),
      s: numeroCss(csFoto.getPropertyValue('--ss'), 1),
      r: numeroCss(csFoto.getPropertyValue('--sr'), 0),
    };
    if (anterior === null) escenario.removeAttribute('data-pose');
    else escenario.setAttribute('data-pose', anterior);
    return resultado;
  }

  // Centro de la tarjeta menos centro de la tarjeta Lago levantada, en cqw. Se mide una
  // vez por layout con offsetLeft/Top (ignoran los transform inline) y se
  // recalcula solo si cambia el marco o la propia tarjeta (p. ej. al cargar la
  // tipografía). Nunca dentro del bucle de animación.
  function medirTarjeta() {
    if (!msgEl || !piezasEl['tarjeta-lago'] || !escenario) return false;
    const ancho = escenario.clientWidth;
    if (!ancho) return false;
    const u = ancho / 100;
    const lago = piezasEl['tarjeta-lago'];
    if (!lago) return false;
    const cx = msgEl.offsetLeft + msgEl.offsetWidth / 2;
    const cy = msgEl.offsetTop + msgEl.offsetHeight / 2;
    // La tarjeta de mensaje sale de la tarjeta Lago mientras está levantada
    // LEVANTAR cqw (3.8 % del lienzo) por encima de su caja.
    const bx = (piezasWrap ? piezasWrap.offsetLeft : 0)
      + lago.offsetLeft + lago.offsetWidth / 2;
    const by = (piezasWrap ? piezasWrap.offsetTop : 0)
      + lago.offsetTop + lago.offsetHeight / 2 - LEVANTAR * u;
    const dx = redondear((bx - cx) / u, 3);
    const dy = redondear((by - cy) / u, 3);
    if (Math.abs(dx - tarjetaDelta.x) < 0.005 && Math.abs(dy - tarjetaDelta.y) < 0.005) return false;
    tarjetaDelta = { x: dx, y: dy };
    return true;
  }

  function esCelular(ancho) {
    return ancho < 560;
  }

  // El prototipo toma el escenario recién aquí (sin JS queda el arte original).
  escenario.removeAttribute('data-moment');
  escenario.setAttribute('data-prototipo', '');
  if (capasWrap) capasWrap.hidden = false;
  if (controles) controles.hidden = false;
  esMovil = esCelular(marco ? marco.getBoundingClientRect().width : Infinity);
  let poses = leerPoses();
  medirTarjeta();

  const todasLasImagenes = Array.from(escenario.querySelectorAll('img'));

  function visibleAhora() {
    const rect = escenario.getBoundingClientRect();
    const alto = window.innerHeight || document.documentElement.clientHeight || 0;
    if (rect.height <= 0 || alto <= 0) return true;
    const visible = Math.max(0, Math.min(rect.bottom, alto) - Math.max(rect.top, 0));
    return visible / rect.height >= 0.25;
  }

  const app = {
    modo: 'cargando',
    tiempo: 0,
    tiempoBase: 0,
    pausado: false,
    seleccion: null,
    retorno: null,
    arranque: null,
    terminado: false,
    capaActual: null,
    capaReducida: null,
    oculto: 'IntersectionObserver' in window ? !visibleAhora() : false,
  };

  let ultimoEstado = null;
  let hoverCapa = null;
  const mascaras = {};

  // ---------- Escritura DOM (solo lo que cambió) ----------
  const caches = new WeakMap();
  const animando = new Map();
  let ahora = 0;
  let corriendo = false;

  function marcarAnimado(el, tipo) {
    if (!corriendo) return;
    animando.set(el, ahora + 280);
    const actual = el.style.willChange;
    let destino = actual;
    if (tipo === 'transform') destino = actual === 'opacity' ? 'transform, opacity' : 'transform';
    else destino = actual === 'transform' ? 'transform, opacity' : 'opacity';
    if (destino !== actual) el.style.willChange = destino;
  }

  function fijar(el, prop, valor) {
    if (!el) return;
    let c = caches.get(el);
    if (!c) {
      c = {};
      caches.set(el, c);
    }
    if (c[prop] === valor) return;
    c[prop] = valor;
    if (prop === 'transform') {
      el.style.transform = valor;
      marcarAnimado(el, 'transform');
    } else if (prop === 'opacity') {
      el.style.opacity = valor;
      marcarAnimado(el, 'opacity');
    } else if (prop === 'z') {
      el.style.zIndex = valor;
    }
  }

  function limpiarWillChange() {
    for (const el of animando.keys()) el.style.willChange = '';
    animando.clear();
  }

  function depurarWillChange() {
    for (const [el, expira] of Array.from(animando.entries())) {
      if (expira <= ahora) {
        el.style.willChange = '';
        animando.delete(el);
      }
    }
  }

  function aplicarEstado(estado) {
    ahora = typeof performance !== 'undefined' ? performance.now() : Date.now();
    fijar(originalEl, 'opacity', opacidadCss(estado.original));
    for (const plano of PLANOS) {
      const el = planosEl[plano];
      const v = estado.planos[plano];
      if (!el) continue;
      fijar(el, 'transform', `translate(${cqwCss(v.x)}, ${cqwCss(v.y)}) scale(${redondear(v.s, 4)})`);
      fijar(el, 'opacity', opacidadCss(opacidadVisiblePlano(estado, plano)));
      fijar(el, 'z', String(estado.z[plano] || Z_BASE[plano]));
    }
    const placa = estado.planos.placa;
    fijar(piezasWrap, 'transform', `translate(${cqwCss(placa.x)}, ${cqwCss(placa.y)}) scale(${redondear(placa.s, 4)})`);
    fijar(piezasWrap, 'opacity', opacidadCss(placa.o));
    for (const p of PIEZAS) {
      const el = piezasEl[p];
      const v = estado.piezas[p];
      const e = imgs[p];
      fijar(el, 'transform', `translate(${cqwCss(v.x)}, ${cqwCss(v.y)}) scale(${redondear(v.s, 4)}) rotate(${redondear(v.r, 4)}deg)`);
      fijar(el, 'opacity', opacidadCss(v.o * estado.comp));
      if (e.casa) fijar(e.casa, 'opacity', opacidadCss(v.casa));
      if (e.suelta) {
        fijar(e.suelta, 'opacity', opacidadCss(v.suelta));
        fijar(e.suelta, 'transform', `translate(${cqwCss(v.sx)}, ${cqwCss(v.sy)}) scale(${redondear(v.ss, 4)}) rotate(${redondear(v.sr, 4)}deg)`);
      }
      if (e.nueva) {
        fijar(e.nueva, 'opacity', opacidadCss(v.nueva));
        fijar(e.nueva, 'transform', `translate(${cqwCss(v.nx)}, ${cqwCss(v.ny)}) scale(${redondear(v.ns, 4)}) rotate(${redondear(v.nr, 4)}deg)`);
      }
      if (e.nuevaSuelta) {
        fijar(e.nuevaSuelta, 'opacity', opacidadCss(v.nuevaSuelta));
        fijar(e.nuevaSuelta, 'transform', `translate(${cqwCss(v.nx)}, ${cqwCss(v.ny)}) scale(${redondear(v.ns, 4)}) rotate(${redondear(v.nr, 4)}deg)`);
      }
      // Sombras: siempre debajo de todos los cortes (DOM + z-index). La vieja
      // sigue a la foto vieja (sx/sy/ss/sr) y la nueva a la foto nueva (nx/ny/ns/nr).
      if (e.sombra) {
        fijar(e.sombra, 'opacity', opacidadCss(v.sombra * SOMBRA_ALFA));
        fijar(e.sombra, 'transform', `translate(${cqwCss(v.sx)}, ${cqwCss(v.sy + SOMBRA_DY)}) scale(${redondear(v.ss * v.sombraEscala, 4)}) rotate(${redondear(v.sr, 4)}deg)`);
      }
      if (e.sombraNueva) {
        fijar(e.sombraNueva, 'opacity', opacidadCss(v.sombraNueva * SOMBRA_ALFA));
        fijar(e.sombraNueva, 'transform', `translate(${cqwCss(v.nx)}, ${cqwCss(v.ny + SOMBRA_DY)}) scale(${redondear(v.ns * v.sombraNuevaEscala, 4)}) rotate(${redondear(v.nr, 4)}deg)`);
      }
      if (e.tenue) fijar(e.tenue, 'opacity', opacidadCss(v.tenue));
    }
    fijar(quadEl, 'opacity', opacidadCss(estado.quad * estado.comp));
    fijar(chipEl, 'opacity', opacidadCss(estado.chip.o * estado.comp));
    fijar(chipEl, 'transform', `translateY(-50%) scale(${redondear(estado.chip.s, 4)})`);
    fijar(msgEl, 'opacity', opacidadCss(estado.mensaje.o * estado.comp));
    fijar(msgEl, 'transform', `translate(${cqwCss(estado.mensaje.x)}, ${cqwCss(estado.mensaje.y)}) scale(${redondear(estado.mensaje.s, 4)})`);

    // Riel de capas: en escritorio cada botón sigue a su plano y su guía se
    // estira o encoge con scaleX; en celular la fila queda fija.
    for (const capa of CAPAS) {
      const plano = CAPA_A_PLANO[capa];
      const btn = botonesCapa[capa];
      const guia = guiasCapa[capa];
      const uiCapa = estado.capas && estado.capas[capa] ? estado.capas[capa] : { o: 1, guia: 1 };
      const crece = clamp01(uiCapa.guia);
      if (btn) {
        fijar(btn, 'opacity', opacidadCss(uiCapa.o));
        fijar(btn, 'z', estado.pila && estado.capa === capa ? '2' : '1');
      }
      if (btn && estado.pila && !esMovil) {
        const s = estado.planos[plano];
        fijar(btn, 'transform', `translateY(${cqwCss(s.y * 0.9)})`);
        if (guia) {
          const gb = GUIA_BASE[plano];
          const largo = 77.6667 - gb;
          const esquinaX = 40.1667 + 0.9 * s.x + (gb - 40.1667) * s.s;
          const ratio = Math.max(0, (77.6667 - esquinaX) / largo);
          fijar(guia, 'transform', `scaleX(${redondear(ratio * crece, 4)})`);
        }
      } else {
        if (btn) fijar(btn, 'transform', 'translateY(0cqw)');
        if (guia) fijar(guia, 'transform', `scaleX(${redondear(crece, 4)})`);
      }
    }
  }

  // ---------- Estado actual y reloj ----------
  function capaSeleccionada() {
    if (app.modo === 'reducido') return app.capaReducida;
    if (app.modo === 'capas') return app.capaActual;
    return null;
  }

  function estadoBoton() {
    if (app.modo === 'reducido') return { oculto: true };
    if (app.modo === 'fin') return { oculto: true };
    if (app.terminado) return { oculto: true }; // después del reposo final no hay «Reanudar»
    if (app.modo === 'capas' || app.modo === 'retorno') return { texto: 'Reanudar', icono: 'reanudar' };
    if ((app.modo === 'auto' || app.modo === 'arranque') && app.pausado) return { texto: 'Reanudar', icono: 'reanudar' };
    return { texto: 'Pausar', icono: 'pausar' };
  }

  function estadoActual() {
    const o = opciones();
    switch (app.modo) {
      case 'reducido':
        return app.capaReducida ? estadoObjetivoCapa(poses, app.capaReducida, o) : estadoReposo(poses, o);
      case 'cargando':
        return estadoReposo(poses, o);
      case 'arranque':
        return estadoArranque(app.arranque ? app.arranque.ms : 0, poses, o);
      case 'capas': {
        const s = app.seleccion;
        if (!s) return estadoReposo(poses, o);
        return estadoCapa(s.ms, s.inicio, poses, s.destino, o);
      }
      case 'retorno':
        return estadoRetorno(app.retorno ? app.retorno.ms : DURACION_RETORNO, app.retorno.inicio, poses, o);
      case 'fin':
        return estadoEn(DURACION_CICLO, poses, o);
      default:
        return estadoEn(app.tiempo, poses, o);
    }
  }

  const ui = { quieto: null, botonTexto: null, botonIcono: null, botonOculto: null };
  let timerPausa = 0;

  function actualizarUI() {
    const capaSel = capaSeleccionada();
    for (const capa of CAPAS) {
      const btn = botonesCapa[capa];
      if (!btn) continue;
      const pressed = String(capa === capaSel);
      if (btn.getAttribute('aria-pressed') !== pressed) btn.setAttribute('aria-pressed', pressed);
    }
    if (controles) controles.hidden = app.modo === 'reducido';
    if (botonPausa) {
      const b = estadoBoton();
      const oculto = Boolean(b.oculto);
      if (ui.botonOculto !== oculto) {
        ui.botonOculto = oculto;
        window.clearTimeout(timerPausa);
        if (oculto) {
          // Se desvanece y recién después se oculta; el espacio de la fila se
          // conserva (min-block-size en CSS). Si tenía el foco, pasa a Diseño visual.
          if (document.activeElement === botonPausa && botonesCapa.diseno) {
            botonesCapa.diseno.focus({ preventScroll: true });
          }
          botonPausa.style.opacity = '0';
          timerPausa = window.setTimeout(() => {
            if (ui.botonOculto) botonPausa.hidden = true;
          }, 170);
        } else {
          botonPausa.hidden = false;
          botonPausa.style.opacity = '';
        }
      }
      if (!oculto) {
        if (ui.botonTexto !== b.texto && textoPausa) {
          ui.botonTexto = b.texto;
          textoPausa.textContent = b.texto;
        }
        if (ui.botonIcono !== b.icono) {
          ui.botonIcono = b.icono;
          botonPausa.dataset.estado = b.icono;
        }
      }
    }
  }

  function esQuieto(estado) {
    if (app.modo === 'fin') return true;
    if (app.modo === 'capas' && app.seleccion && app.seleccion.reposo) return true;
    if ((app.modo === 'auto' || app.modo === 'arranque') && app.pausado) return esEstadoQuieto(estado, poses, opciones());
    return false;
  }

  function render() {
    const estado = estadoActual();
    ultimoEstado = estado;
    aplicarEstado(estado);
    actualizarUI();
    const quieto = esQuieto(estado);
    if (ui.quieto !== quieto) {
      ui.quieto = quieto;
      if (quieto) escenario.setAttribute('data-quieto', '');
      else escenario.removeAttribute('data-quieto');
    }
    if (!quieto) aplicarHover(null);
    depurarWillChange();
  }

  function debeCorrer() {
    if (app.modo === 'reducido' || app.modo === 'fin' || app.modo === 'cargando') return false;
    if ((app.modo === 'auto' || app.modo === 'arranque') && app.pausado) return false;
    if (app.modo === 'capas' && app.seleccion && app.seleccion.reposo) return false;
    if (app.oculto || document.hidden) return false;
    return true;
  }

  let rafId = null;
  let ultimoTs = null;

  function iniciarReloj() {
    if (rafId !== null || !debeCorrer()) return;
    corriendo = true;
    ultimoTs = null;
    rafId = window.requestAnimationFrame(tic);
  }

  function detenerReloj() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    ultimoTs = null;
    corriendo = false;
    limpiarWillChange();
  }

  function sincronizarReloj() {
    if (debeCorrer()) iniciarReloj();
    else detenerReloj();
  }

  function tic(ts) {
    rafId = null;
    if (!debeCorrer()) {
      corriendo = false;
      limpiarWillChange();
      ultimoTs = null;
      return;
    }
    const dt = ultimoTs === null ? 0 : limitarDelta(ts - ultimoTs);
    ultimoTs = ts;
    if (app.modo === 'arranque' && app.arranque) {
      app.arranque.ms = Math.min(DURACION_ARRANQUE, app.arranque.ms + dt);
      if (app.arranque.ms >= DURACION_ARRANQUE) {
        app.modo = 'auto';
        app.tiempo = 0;
        app.arranque = null;
      }
    } else if (app.modo === 'auto') {
      app.tiempo = Math.min(DURACION_CICLO, app.tiempo + dt);
      if (app.tiempo >= DURACION_CICLO) {
        app.modo = 'fin';
        app.terminado = true;
      }
    } else if (app.modo === 'capas' && app.seleccion) {
      app.seleccion.ms = Math.min(app.seleccion.duracion, app.seleccion.ms + dt);
      if (app.seleccion.ms >= app.seleccion.duracion) app.seleccion.reposo = true;
    } else if (app.modo === 'retorno' && app.retorno) {
      app.retorno.ms = Math.min(DURACION_RETORNO, app.retorno.ms + dt);
      if (app.retorno.ms >= DURACION_RETORNO) {
        const r = app.retorno;
        app.retorno = null;
        if (r.fin) {
          app.modo = 'fin';
          app.tiempo = DURACION_CICLO;
          app.terminado = true;
        } else {
          app.modo = 'auto';
          app.tiempo = r.beat;
        }
      }
    }
    render();
    if (debeCorrer()) rafId = window.requestAnimationFrame(tic);
    else {
      corriendo = false;
      limpiarWillChange();
      ultimoTs = null;
    }
  }

  // ---------- Anuncio solo en selección manual ----------
  let anuncioTimer = 0;
  function anunciarCapa(destino) {
    if (!anuncio) return;
    window.clearTimeout(anuncioTimer);
    anuncio.textContent = '';
    anuncioTimer = window.setTimeout(() => {
      anuncio.textContent = `Capa ${NOMBRES_CAPA[destino]} seleccionada. La animación se detuvo.`;
    }, 40);
  }

  // ---------- Selección de capa (botón o plano) ----------
  function aplicarHover(capa) {
    if (capa === hoverCapa) return;
    hoverCapa = capa || null;
    if (hoverCapa) escenario.dataset.hover = CAPA_A_PLANO[hoverCapa];
    else delete escenario.dataset.hover;
    escenario.style.cursor = hoverCapa ? 'pointer' : '';
  }

  function elegirCapa(destino, manual = true) {
    if (!CAPAS.includes(destino)) return;
    aplicarHover(null);
    if (app.modo === 'reducido') {
      app.capaReducida = destino;
      app.capaActual = destino;
      render();
      if (manual) anunciarCapa(destino);
      return;
    }
    if (app.modo === 'cargando') return;
    const actual = estadoActual();
    const o = opciones();
    const duracion = duracionCapa(actual, poses, destino, o);
    if (app.modo !== 'capas' && app.modo !== 'retorno') app.tiempoBase = app.modo === 'fin' ? DURACION_CICLO : app.tiempo;
    app.capaActual = destino;
    app.pausado = false;
    app.retorno = null;
    if (duracion <= 0) {
      app.modo = 'capas';
      app.seleccion = { inicio: actual, destino, ms: 0, duracion: 0, reposo: true };
      render();
      if (manual) anunciarCapa(destino);
      sincronizarReloj();
      return;
    }
    app.modo = 'capas';
    app.seleccion = { inicio: actual, destino, ms: 0, duracion, reposo: false };
    render();
    if (manual) anunciarCapa(destino);
    sincronizarReloj();
  }

  function reanudarCiclo() {
    if (app.terminado) return; // tras el reposo final no hay «Reanudar»
    const actual = estadoActual();
    const paso = reanudarEn(actual.fotoNueva === true, app.tiempoBase);
    app.modo = 'retorno';
    app.seleccion = null;
    app.capaActual = null;
    app.retorno = { inicio: actual, ms: 0, beat: paso.beat, fin: paso.fin };
    app.pausado = false;
    render();
    sincronizarReloj();
  }

  // Arranque de la pasada única (después de esperar las imágenes o al volver
  // de movimiento reducido): funde el arte en reposo y sigue con la entrada.
  function iniciarArranque() {
    app.modo = 'arranque';
    app.arranque = { ms: 0 };
    app.tiempo = 0;
    app.tiempoBase = 0;
    app.pausado = false;
    app.seleccion = null;
    app.retorno = null;
    app.capaActual = null;
    app.terminado = false;
    render();
    sincronizarReloj();
  }

  // ---------- Controles ----------
  for (const capa of CAPAS) {
    const btn = botonesCapa[capa];
    if (btn) btn.addEventListener('click', () => elegirCapa(capa, true));
  }

  if (botonPausa) {
    botonPausa.addEventListener('click', () => {
      if (app.modo === 'reducido' || app.modo === 'fin') return;
      if (app.modo === 'capas' || app.modo === 'retorno') {
        reanudarCiclo();
        return;
      }
      if (app.modo === 'auto' || app.modo === 'arranque') {
        app.pausado = !app.pausado;
        render();
        sincronizarReloj();
      }
    });
  }

  // ---------- Puntero: hover y clic sobre los planos (prueba de alfa) ----------
  function mascaraPlano(plano) {
    const img = planosEl[plano] ? planosEl[plano].querySelector('img') : null;
    if (!img || !img.naturalWidth) return null;
    if (!mascaras[plano]) mascaras[plano] = leerMascara(img);
    return mascaras[plano];
  }

  function capaBajoPuntero(ev) {
    if (!ultimoEstado) return null;
    const estado = ultimoEstado;
    const ordenZ = PLANOS.slice().sort((a, b) => (estado.z[b] || 0) - (estado.z[a] || 0));
    for (const plano of ordenZ) {
      const img = planosEl[plano] ? planosEl[plano].querySelector('img') : null;
      const mask = mascaraPlano(plano);
      if (img && golpeaImagen(img, mask, ev)) return PLANO_A_CAPA[plano];
    }
    return null;
  }

  const mqlHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (mqlHover.matches) {
    escenario.addEventListener('pointermove', (ev) => aplicarHover(capaBajoPuntero(ev)));
    escenario.addEventListener('pointerleave', () => aplicarHover(null));
  }
  escenario.addEventListener('click', (ev) => {
    const capa = capaBajoPuntero(ev);
    if (capa) elegirCapa(capa, true);
  });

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

  document.addEventListener('visibilitychange', () => sincronizarReloj());

  let eraCelular = esMovil;
  if ('ResizeObserver' in window && marco) {
    const observadorTamano = new ResizeObserver((entradas) => {
      const ancho = entradas[entradas.length - 1].contentRect.width;
      const ahoraCelular = esCelular(ancho);
      if (ahoraCelular === eraCelular) return;
      eraCelular = ahoraCelular;
      const capturado = ultimoEstado;
      esMovil = ahoraCelular;
      poses = leerPoses();
      medirTarjeta();
      if (app.modo === 'capas' && app.seleccion && !app.seleccion.reposo) {
        const destino = app.seleccion.destino;
        app.seleccion = {
          inicio: capturado || estadoActual(),
          destino,
          ms: 0,
          duracion: duracionCapa(capturado || estadoActual(), poses, destino, opciones()),
          reposo: false,
        };
      } else if (app.modo === 'capas' && app.seleccion) {
        const destino = app.seleccion.destino;
        const fotoNueva = capturado ? capturado.fotoNueva === true : false;
        app.seleccion = {
          inicio: estadoObjetivoCapa(poses, destino, { ...opciones(), fotoNueva }),
          destino,
          ms: 0,
          duracion: 0,
          reposo: true,
        };
      }
      render();
    });
    observadorTamano.observe(marco);
    // Cualquier cambio de ancho del marco mueve el centro de la tarjeta en cqw.
    const observadorAncho = new ResizeObserver(() => {
      if (medirTarjeta() && !corriendo) render();
    });
    observadorAncho.observe(marco);
    if (msgEl) observadorAncho.observe(msgEl);
  }

  // ---------- Movimiento reducido ----------
  const mqlReduccion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function aplicarReduccion() {
    if (mqlReduccion.matches) {
      const capa = app.modo === 'capas' && app.seleccion
        ? app.seleccion.destino
        : (app.modo === 'reducido' ? app.capaReducida : null);
      detenerReloj();
      app.modo = 'reducido';
      app.capaReducida = capa;
      app.capaActual = capa;
      app.pausado = false;
      app.seleccion = null;
      app.retorno = null;
      app.arranque = null;
      render();
      return;
    }
    if (app.modo === 'reducido') {
      app.capaReducida = null;
      app.capaActual = null;
      iniciarArranque();
    }
  }

  // ---------- Arranque ----------
  const parametros = new URLSearchParams(window.location.search);
  const valorT = parametros.get('t');
  const tiempoPedido = valorT !== null && valorT.trim() !== '' ? Number(valorT) : NaN;
  const capaParam = parametros.get('capa');
  const capaInicial = capaParam && CAPAS.includes(capaParam) ? capaParam : null;

  if (mqlReduccion.matches) {
    app.modo = 'reducido';
    app.capaReducida = capaInicial;
    app.capaActual = capaInicial;
    render();
  } else if (capaInicial) {
    const o = opciones();
    app.modo = 'capas';
    app.capaActual = capaInicial;
    app.tiempoBase = 0;
    app.seleccion = {
      inicio: estadoObjetivoCapa(poses, capaInicial, o),
      destino: capaInicial,
      ms: 0,
      duracion: 0,
      reposo: true,
    };
    render();
  } else if (Number.isFinite(tiempoPedido)) {
    app.tiempo = Math.min(Math.max(tiempoPedido, 0), DURACION_CICLO);
    if (app.tiempo >= DURACION_CICLO) {
      app.modo = 'fin';
      app.tiempo = DURACION_CICLO;
      app.terminado = true;
      app.pausado = false;
    } else {
      app.modo = 'auto';
      app.pausado = true;
    }
    render();
  } else {
    app.modo = 'cargando';
    render();
    decodificar(todasLasImagenes, 1200).then(() => {
      if (app.modo !== 'cargando') return;
      if (mqlReduccion.matches) {
        aplicarReduccion();
        return;
      }
      iniciarArranque();
    });
  }

  if (typeof mqlReduccion.addEventListener === 'function') {
    mqlReduccion.addEventListener('change', aplicarReduccion);
  } else if (typeof mqlReduccion.addListener === 'function') {
    mqlReduccion.addListener(aplicarReduccion);
  }
}

if (typeof document !== 'undefined') {
  const arrancar = () => {
    try {
      iniciar();
    } catch {
      // Ante cualquier fallo, el hero vuelve al arte original completo con los
      // controles ocultos (el HTML ya trae data-moment="rest" y hidden).
      const escenario = document.querySelector('.hero-capas');
      if (escenario) {
        escenario.removeAttribute('data-prototipo');
        escenario.removeAttribute('data-pose');
        escenario.setAttribute('data-moment', 'rest');
      }
      document.querySelectorAll('.hero-capas-capas, .hero-capas-controles').forEach((n) => {
        n.hidden = true;
      });
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar, { once: true });
  } else {
    arrancar();
  }
}
