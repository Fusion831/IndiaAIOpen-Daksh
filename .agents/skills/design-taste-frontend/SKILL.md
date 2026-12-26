---
name: design-taste-frontend
description: Anti-slop frontend design directive inspired by leonxlnx/taste-skill. Enforces Brief Inference, visual restraint, layout variety, typographic pairing, dependency hygiene, and responsive review gates.
---

# Design Taste Frontend

## 1. Brief Inference & Design Read
Before writing UI code, write a one-line **Design Read** naming the page kind, audience, tone/vibe, and design family (e.g., Swiss-industrial monochrome operations desk).

## 2. Three Configuration Dials
Set dials explicitly per surface (`1–10`):
- `DESIGN_VARIANCE`: Layout asymmetry and variety (`1` strict symmetry, `10` editorial asymmetry).
- `MOTION_INTENSITY`: Animation presence (`1` static/hover-only, `10` cinematic).
- `VISUAL_DENSITY`: Information packing (`1` airy gallery, `10` dense cockpit).

## 3. Anti-Slop Constraints
- Reject default purple/violet/indigo SaaS branding unless explicitly requested.
- Avoid neon glow blobs, marketing hero bloat on operational screens, and repetitive floating card soup.
- Prefer hairline-divided unified strips and precision list views for scannable queues.
- Enforce crisp typographic hierarchy (distinct display, body, and tabular mono voices).
- Use `DESIGN.md` semantic tokens exported via `@google/design.md` rather than ad-hoc hex sprawl.

## 4. Architecture & Verification Gates
- Verify dependencies in `package.json` before importing third-party icon or router packages.
- Isolate interactive elements into focused, reusable components rather than giant single-file pages.
- Validate lint, TypeScript build, contrast (WCAG AA ≥ 4.5:1), and desktop/mobile responsiveness.
