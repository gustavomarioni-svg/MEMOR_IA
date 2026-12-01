# Memor_IA — Actualización 02: UX/UI revisada y tutorial para la web

> Delta sobre `docs/MEMOR_IA_SPEC.md`: corrige y amplía medidas, pantallas, lenguaje público, baúl de demostración, deck y página tutorial para `aichemist.solutions`.

## 1. Resumen de cambios

- Ocho pantallas con medidas y textos exactos (`Inicio`, `Recuerdo del día`, `Quiz de hitos`, `Cierre`, `Bienvenida paso 2`, `Baúl`, `Agregar recuerdo`, `Pausa del Guardián`).
- Regla de contacto en la Pausa: muestra el nombre del contacto si está cargado; si no, "Llamar a un familiar" llevando a Ajustes.
- Regla de encuadre de fotos: `object-fit: cover` solo si se pierde menos del 12 % de la imagen; si no, `contain` sobre `--paper`. Miniaturas del baúl permiten `cover`.
- Lenguaje público exacto y verificable (sin "cero alucinaciones", "privacidad absoluta", "0 bytes", "Fase 1 completada", "17 + 3", "transparencia total").
- Baúl de demostración en `public/demo/` sin fotos reales de personas + script `npm run capturas` a `390 × 844 px`.
- Página tutorial "Cómo funciona Memor_IA" con identidad oficial de AiCHEMIST.
- Correcciones al deck de presentación (sin cortes, Manrope autohospedada, cuerpo >= 18 px, experiencia antes de principios, tarjeta propia a créditos creativos).
