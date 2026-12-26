---
version: alpha
name: Dellivery Control Desk
description: Swiss-industrial monochrome operations desk with dispatch-emerald outcomes and calm reading surfaces for NDR recovery.
---

# Dellivery Control Desk

## Overview

Dellivery Control Desk is an operational command surface built for two distinct user intents:

- **Operate Mode (`/` Control Tower, `/brands` Brand Rules):** Dense enough to scan active delivery failures, trigger syncs, toggle human takeover, and edit brand policies with minimal clicks. Calm visual restraint replaces marketing hero bloat.
- **Read Mode (`/resolved-tickets`, `/resolved-tickets/:ticketId`):** Generous horizontal rhythm, crisp hairline row separation, plain-English summaries, and an authentic WhatsApp-inspired dark transcript canvas so non-technical reviewers can audit every conversation effortlessly.

**Taste Dials:** `DESIGN_VARIANCE=6` · `MOTION_INTENSITY=5` · `VISUAL_DENSITY=6`.

## Colors

The palette abandons generic purple SaaS gradients in favor of matte obsidian neutrals, alabaster primary actions, and restrained logistics signals.

- **Alabaster Primary (`primary` #F3F4F6):** High-contrast monochrome focal actions and active rail indicators paired with Obsidian ink (`on-primary` #0A0B0E).
- **Obsidian Layers (`surface-canvas`, `surface-panel`, `surface-card`, `surface-elevated`):** Four subtle luminance steps separated by `1px` hairlines (`border-hairline`, `border-focus`) instead of heavy drop shadows.
- **Dispatch Signals:** Emerald (`status-saved`) marks deliveries saved from return; Amber (`status-return`) marks confirmed returns; Coral (`status-alert`) marks support escalations and STOP opt-outs; Steel Slate (`secondary`) marks neutral telemetry.

```yaml
colors:
  primary: "#F3F4F6"
  on-primary: "#0A0B0E"
  secondary: "#94A3B8"
  surface-canvas: "#0A0B0E"
  surface-panel: "#101216"
  surface-card: "#15181E"
  surface-elevated: "#1C2028"
  border-hairline: "#232730"
  border-focus: "#3A404D"
  text-primary: "#F3F4F6"
  text-secondary: "#9CA3AF"
  text-muted: "#7D8596"
  status-saved: "#6EE7B7"
  status-saved-bg: "#0F241A"
  status-return: "#FCD34D"
  status-return-bg: "#241D0F"
  status-alert: "#FCA5A5"
  status-alert-bg: "#241114"
  chat-customer-bg: "#10291F"
  chat-customer-text: "#ECFDF5"
  chat-agent-bg: "#181C24"
  chat-agent-text: "#E5E7EB"
```

## Typography

Three intentional type voices create crisp hierarchy without clutter:

- **Display & Headings (`Plus Jakarta Sans`):** Tight tracking (`-0.025em`) gives operational titles quiet precision.
- **Body & Chat (`Inter`):** High legibility for English, Hinglish, Devanagari, and Tamil script bubbles.
- **Telemetry & Identifiers (`JetBrains Mono`):** Used for AWBs, rupee costs, token metrics, and timestamps with `tabular-nums`.

```yaml
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.025em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.06em
  mono-awb:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.01em
```

## Layout

Desktop uses a fixed `228px` navigation rail paired with a fluid main workspace capped at `1440px`. Operational metrics sit inside **unified hairline-divided strips** rather than isolated floating boxes to prevent card soup. Spacing adheres to a strict `4px` base grid.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
```

## Elevation & Depth

Depth relies on subtle background luminance shifts (`#0A0B0E` -> `#101216` -> `#15181E` -> `#1C2028`), `1px` crisp hairlines, and a **pointer-tracking neutral alabaster spotlight** inside interactive rows and cards. Neon glow shadows are banned; active focus uses a thin left rail indicator and border luminance shift (`border-hairline` -> `border-focus`).

## Shapes

Consistent radii maintain structural discipline: `6px` for keycaps and compact controls, `10px` for buttons/inputs/rows, `14px` for unified panels and chat frames, and `9999px` strictly for status dots and compact semantic pills.

```yaml
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Motion is functional and brisk: route transitions settle quickly (`240ms`), chat bubbles step in gently (`220ms`), and focus/hover states transition cleanly (`160ms`). Avoid bouncy springs or looping decorative animations.

```yaml
motion:
  state-change:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  bubble-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

Primary surfaces speak strictly in **plain operational English** for Gurugram NDR desk leads and D2C brand owners:

- Translate internal codes automatically (`CUSTOMER_NOT_REACHABLE` -> *Customer Unreachable*, `ADDRESS_ISSUE` -> *Wrong / Incomplete Address*, `rto_confirmed` -> *Return Confirmed*, `opted_out` -> *Unsubscribed (STOP)*).
- Hide raw JSON payloads, token counts, and idempotency keys inside collapsed *Technical details* disclosures.
- Keep action labels concrete (*Resolved Tickets*, *Sync New Issues*, *Take Over Chat*, *Send Reminder*).

## Components

Every token defined in this specification maps directly to the core desk primitives below:

```yaml
components:
  page-shell:
    backgroundColor: "{colors.surface-canvas}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    padding: "{spacing.lg}"
  sidebar-panel:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-sm}"
    padding: "{spacing.md}"
    width: 228px
  command-header:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.text-primary}"
    typography: "{typography.headline-lg}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  button-secondary:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  focus-card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-primary}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  ticket-row:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.text-primary}"
    typography: "{typography.mono-awb}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  telemetry-strip:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xs}"
  pill-saved:
    backgroundColor: "{colors.status-saved-bg}"
    textColor: "{colors.status-saved}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
  pill-return:
    backgroundColor: "{colors.status-return-bg}"
    textColor: "{colors.status-return}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
  pill-alert:
    backgroundColor: "{colors.status-alert-bg}"
    textColor: "{colors.status-alert}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
  chat-bubble-customer:
    backgroundColor: "{colors.chat-customer-bg}"
    textColor: "{colors.chat-customer-text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
  chat-bubble-agent:
    backgroundColor: "{colors.chat-agent-bg}"
    textColor: "{colors.chat-agent-text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
  meta-caption:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.text-muted}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
  hairline-divider:
    backgroundColor: "{colors.border-hairline}"
    height: 1px
  focus-ring:
    backgroundColor: "{colors.border-focus}"
    height: 1px
```

## Do's and Don'ts

- **Do** use Alabaster (`#F3F4F6`) strictly for the single primary action per screen and active indicators.
- **Do** group KPI metrics inside a single hairline-divided strip rather than separate boxed cards.
- **Do** maintain WCAG AA contrast (4.5:1 minimum) across every text/surface pair.
- **Do** keep ticket queues scannable with a hairline list default, reserving cards as an optional browsing mode.
- **Don't** introduce purple, violet, or neon-indigo branding accents anywhere in the interface.
- **Don't** render marketing hero banners, glowing background blobs, or raw internal system enums on primary views.
- **Don't** mix sharp corners (`0px`) with soft rounded panels (`14px`) inside the same cluster.
