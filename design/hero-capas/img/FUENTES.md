# Fuentes de las imágenes de reemplazo

## `foto-nueva.webp`

- **Obra:** «Senda Sur Atardecer», ilustración de un caminante con los brazos
  abiertos y mochila, de espaldas, frente a un atardecer serrano con sol y
  montañas en capas.
- **Autoría y origen:** ilustración aportada por el dueño del sitio para
  reemplazar la foto de la pieza «foto» del hero. El archivo entregado es
  `Senda-Sur-Atardecer-2400x1386.png` (2400 × 1386 px); se guardó una copia de
  trabajo en `recorte/fuente-senda-sur-atardecer.png` para que el recorte sea
  reproducible. No proviene de un banco de imágenes.
- **Licencia:** uso autorizado por el dueño del sitio para este proyecto. La
  foto de dominio público anterior de la travesía Tongass (USDA Forest Service)
  ya no se usa en ninguna pieza ni derivado.
- **Transformación:** la ilustración se usa completa, sin recorte, sin
  corrección de color y sin espejo (su aspecto ya coincide con el cuadrilátero
  interior). Se proyecta con homografía al cuadrilátero interior del marco
  original de `foto.webp`, con máscara de esquinas redondeadas y remuestreo
  supermuestreado. El marco, su grosor, sus esquinas, su sombra y el canal alfa
  son los píxeles originales de `foto.webp`; el máster de `recorte/foto_nueva.py`
  se guarda sin pérdida y luego `recorte/aligerar_hero.py` genera el WebP/AVIF
  liviano final (con borde limpio). Los cortes sueltos y derivados móviles se
  generan con `recorte/piezas_sueltas.py` y `recorte/foto_nueva_movil.py`.

## `diseno-visual.webp`

- Exportación a 1600 px (alfa premultiplicado, LANCZOS) del plano superior
  original `RW_Diseño_Visual.png` a través de la versión 3200 px q80
  (`Ilustraciones RW/Optimizadas/Rodriguez-Web-Diseno-Visual-3200-q80.webp`).
  Es el mismo arte que `assets/images/hero/design-HD.webp`, sin retoques.
- **Uso actual:** sólo lo referencia `momentos.html`. El prototipo del hero ya
  no lo usa (su reposo es la composición de planos y piezas); sus derivados
  móviles (`img/m/diseno-visual*.webp`) se retiraron. **No debe copiarse al
  sitio** al integrar el hero.
