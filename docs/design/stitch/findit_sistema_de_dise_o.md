---
name: "FindIt — Sistema de Diseño Startup & Marketplace"
description: "Sistema de diseño moderno inspirado en Linear, Vercel y shadcn/ui para la plataforma universitaria FindIt."
---

## Overview

FindIt ("Lo que buscas, más cerca de ti") es una plataforma universitaria de objetos perdidos y encontrados con estética de marketplace moderno y aplicación SaaS premium. Combina espacios en blanco generosos, tipografía de alta jerarquía en Plus Jakarta Sans e Inter, iconografía Lucide y tarjetas centradas en fotografías reales de gran tamaño para ofrecer una experiencia atractiva tanto para estudiantes como para administradores.

## Colors

La paleta combina el verde esmeralda (`#059669`) como color primario, verde profundo (`#064E3B`) para acentos de marca y hero, azul noche (`#0F172A`) para tipografía de alto contraste y navegación, y un lienzo claro (`#F8FAFC`) con superficies blancas puras (`#FFFFFF`). Los estados semánticos diferencian claramente objetos **Perdidos** (ámbar), **Encontrados** (verde esmeralda) y **Recuperados** (azul).

```yaml
colors:
  emerald-brand: "#059669"
  deep-green: "#064E3B"
  navy-night: "#0F172A"
  lost-amber: "#F59E0B"
  found-emerald: "#10B981"
  recovered-blue: "#2563EB"
  light:
    primary: "#047857"
    on-primary: "#FFFFFF"
    primary-container: "#ECFDF5"
    on-primary-container: "#064E3B"
    secondary: "#0F172A"
    on-secondary: "#FFFFFF"
    secondary-container: "#EFF6FF"
    on-secondary-container: "#1E40AF"
    tertiary: "#B45309"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FEF3C7"
    on-tertiary-container: "#92400E"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#991B1B"
    background: "#F8FAFC"
    on-background: "#0F172A"
    surface: "#F8FAFC"
    surface-dim: "#E2E8F0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5F9"
    surface-container: "#E2E8F0"
    surface-container-high: "#CBD5E1"
    surface-container-highest: "#94A3B8"
    on-surface: "#0F172A"
    surface-variant: "#D1FAE5"
    on-surface-variant: "#475569"
    outline: "#64748B"
    outline-variant: "#E2E8F0"
    inverse-surface: "#0F172A"
    inverse-on-surface: "#F8FAFC"
    inverse-primary: "#34D399"
  dark:
    primary: "#34D399"
    on-primary: "#064E3B"
    primary-container: "#059669"
    on-primary-container: "#1B1C1C"
    secondary: "#CBD5E1"
    on-secondary: "#0F172A"
    secondary-container: "#1E293B"
    on-secondary-container: "#E2E8F0"
    tertiary: "#FBBF24"
    on-tertiary: "#451A03"
    tertiary-container: "#78350F"
    on-tertiary-container: "#FEF3C7"
    error: "#FCA5A5"
    on-error: "#7F1D1D"
    error-container: "#991B1B"
    on-error-container: "#FEE2E2"
    background: "#0B1120"
    on-background: "#F8FAFC"
    surface: "#0B1120"
    surface-dim: "#0B1120"
    surface-bright: "#1E293B"
    surface-container-lowest: "#0F172A"
    surface-container-low: "#1E293B"
    surface-container: "#334155"
    surface-container-high: "#475569"
    surface-container-highest: "#64748B"
    on-surface: "#F8FAFC"
    surface-variant: "#064E3B"
    on-surface-variant: "#CBD5E1"
    outline: "#64748B"
    outline-variant: "#334155"
    inverse-surface: "#F8FAFC"
    inverse-on-surface: "#0F172A"
    inverse-primary: "#059669"
```

## Typography

**Plus Jakarta Sans** aporta fuerza geométrica y cercanía de startup tecnológica a todos los titulares, mientras **Inter** garantiza legibilidad óptima en metadatos, formularios y tablas SaaS. Para folios y códigos se utiliza **JetBrains Mono**.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 56px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Cuadrícula fluida en móvil y contenedor máximo de 1280px en escritorio, con amplio espacio negativo entre secciones y tarjetas de marketplace en cuadrícula de 3 columnas.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 24px
```

## Elevation & Depth

Superficies blancas sobre fondo gris muy claro (`#F8FAFC`), delimitadas por bordes sutiles de 1px (`outline-variant`) y sombras naturales suaves que responden discretamente al pasar el cursor.

## Shapes

Bordes redondeados amplios entre 12px y 20px para tarjetas, modales y contenedores principales, manteniendo píldoras (`9999px`) para etiquetas de estado.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones rápidas y naturales (150ms) en hover de tarjetas, filtros y botones, animando únicamente `transform`, `opacity` y colores.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Identidad:** FindIt — *"Lo que buscas, más cerca de ti."*
- **Tono:** Cercano, directo y propio de una startup tecnológica universitaria.
- **Estados:** Datos de prototipo claramente identificados en la demostración visual, junto con variantes funcionales de carga, lista vacía y error sin bloquear la experiencia principal.

## Components

- `components/button.html` — Botones principales, secundarios e iconográficos.
- `components/card.html` — Tarjetas de marketplace y métricas SaaS.
- `components/input-field.html` — Campos de formulario amplios.
- `components/badge.html` — Etiquetas de estado Perdido, Encontrado y Recuperado.
- `components/searchbar.html` — Buscador principal de texto.
