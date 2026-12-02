<div align="center">

# Hubei Admissions Data Platform (`notes`)

**100% Static Data & Decision Platform for Hubei Top-Up Undergraduate Admissions (2016–2026)**

[简体中文](./README.md) &nbsp;·&nbsp; **English**

</div>

---

## Overview

A fully static admissions analytics platform powered by **Next.js 16 + Tailwind CSS v4 + ECharts 6**. It indexes 11 years (2016–2026) of Hubei provincial admissions policies, **53 universities** (48 recruiting in 2026), **203 undergraduate majors**, and **811 MOE vocational majors**. All searching, eligibility matching, and school-selection diagnostics run locally in the browser with zero backend or database dependency.

## Core Routes

| Route | Capabilities |
| --- | --- |
| `/` | Overview dashboard: exam countdown, unified search, 2026 recruiting schools, 10-year enrollment & public-ratio trends |
| `/eligible` | Deterministic major eligibility matcher aligned with MOE's 19 categories / 97 groups / 811 vocational majors |
| `/analysis` | Decision analytics: public seat ratios, admission-ratio tiers, shared-exam subject matrix, tuition vs. competition profile |
| `/schools` · `/schools/[id]` | University directory & dossiers: school emblems, eligibility filter, YoY quota deltas, single-subject cutoffs |
| `/majors` · `/majors/[id]` | Undergraduate major directory & dossiers: 14 disciplines, subject clustering, public vs. private trends |
| `/trends` | 2016–2026 policy & admissions timeline, cutoff benchmarks, and provincial regulation archive |

## Architecture

```text
Raw Data      content/data/*.json             # Normalized admissions, major, exam, cutoff & catalog datasets
Build Layer   scripts/build-site-data.mjs     # Compiles public/data/*.json aggregates & anomaly summaries
Engine Layer  lib/zsb/                        # Deterministic scope matching, query engine, metrics & diagnostics
UI Layer      app/ + components/              # Responsive UI + lazy-loaded ECharts 6 visualizations
Static Export out/                            # Next.js static export + RSC prefetch flattening
```

## Local Development & Verification

Requires **Node.js 22.12+**:

```bash
npm install
node scripts/build-site-data.mjs      # Build public/data/*.json
npm run dev                           # Start local dev server
npm test                              # Run Vitest unit tests
npm run types:check                   # Next typegen + TypeScript check
node scripts/check-ui-tokens.mjs      # Design token guard
npm run build                         # Static export to out/
node scripts/verify-static.mjs        # Verify routes & static payloads
```

## License

Licensed under **CC BY-NC-SA 4.0** (Attribution-NonCommercial-ShareAlike 4.0). Free and open for students; commercial redistribution is strictly prohibited.
