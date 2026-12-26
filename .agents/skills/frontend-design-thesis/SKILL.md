---
name: frontend-design-thesis
description: Frontend design thesis and critique workflow inspired by pbakaus/impeccable. Grounds every screen in project context (DESIGN.md), intentional task modes, and a craft floor for polish, accessibility, and clarity.
---

# Frontend Design Thesis

## 1. Context Over Generic Templates
Every interface decision must trace back to real product constraints in `DESIGN.md` (users, task intent, semantic color roles, typography, spacing, and do's/don'ts).

## 2. Intentional Task Modes
Classify every route by primary functional intent before designing it:
- **Persuade:** Landing, marketing, pricing — decisive visual hierarchy and clear CTA.
- **Operate:** Dashboards, control towers, setup consoles — scannability, fast task completion, low clutter.
- **Read:** Transcripts, ticket analysis, documentation — generous line rhythm, plain-English summaries, progressive disclosure.
- **Experience:** Interactive simulators or brand moments — cohesive atmosphere without distracting chrome.

## 3. Craft Floor & Review Pass
Before finishing any UI slice, review across:
- **Critique:** Does each screen have one clear primary action and zero redundant boxes?
- **Clarify:** Are internal enums/technical jargon translated into plain user language?
- **Distill:** Are secondary specs tucked behind collapsible disclosures?
- **Harden:** Are empty, loading, partial-setup, error/recovery, keyboard nav, and `prefers-reduced-motion` states handled?
- **Audit:** Verify WCAG AA contrast (≥ 4.5:1), focus-visible outlines, and clean mobile layouts.
