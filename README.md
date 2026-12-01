# KOSHA

> *"L'univers où agir = être payé, où aider = recevoir, où exister = laisser une trace réelle dans le monde."*

**KOSHA** est l'inverse exact des réseaux sociaux toxiques actuels.
Pas une app — un mouvement mondial.

- **Slug** : `kosha`
- **Domaine** : [kosha.purama.dev](https://kosha.purama.dev)
- **IA** : Aria
- **Famille** : [Purama Ecosystem](https://purama.dev)

## Modules (en construction par phases)

1. **VIDA CORE** — identité, Fil de Vie irréversible, Score d'Humanité
2. **VIDA CAGNOTTE** — 5 types, IA reformulation, redistribution Treezor SEPA
3. **VIDA SOCIAL** — feed inversé positif, Cercles de Vie, Mode Silence
4. **VIDA IA Aria** — assistante universelle qui agit, pas juste qui répond
5. **VIDA MISSIONS** — 8 sources de gains réels
6. **VIDA IMPACT** — Conscious Action Layer™, carte mondiale
7. **VIDA RITUELS** — 6 rituels planétaires hebdomadaires
8. **VIDA DONS** — Asso PURAMA, jeux concours
9. **VIDA NEWSLETTER** — Living Newsletter™
10. **VIDA ESPACE PILOTE** — back-office Tissma

## Stack

- Next.js 15 + React 19 + TypeScript strict + Tailwind 4
- Supabase self-hosted (auth.purama.dev) + Postgres RLS
- Stripe (abonnements) + Treezor (redistribution mensuelle SEPA)
- Anthropic Claude (Aria — Sonnet 4.6 main, Haiku 4.5 fast, Opus 4.7 premium)
- next-intl (16 locales)
- MapLibre + MapTiler (impact mondial)
- Vercel + EAS (mobile post-SASU)

## 7 règles sacrées (jamais violées)

1. Zéro pub externe
2. Zéro toxicité
3. Zéro manipulation (transparence totale Aria)
4. 100% naturel
5. Argent vivant (chaque euro a une trace)
6. Universalité radicale
7. Continuité de vie (Fil de Vie immuable)

## Développement

```bash
npm ci --legacy-peer-deps
npm run lint
npm run dev       # http://localhost:3000
npm run build     # production
npx tsc --noEmit  # type check
```

Le lint utilise le preset privé verrouillé dans `tooling/shared-packages.lock.json`. Dans un clone autonome, le premier lancement utilise GitHub CLI (`gh`) avec un accès en lecture à `puramapro-oss/purama-master`. Les lancements suivants vérifient la copie conservée dans `node_modules/.cache/purama-eslint`. Pour travailler hors ligne dès le premier lancement, définissez `PURAMA_SHARED_SOURCE` sur une copie de la révision privée indiquée dans le verrou. Le workspace PURAMA peut également fournir son dossier voisin `../packages/eslint-config-purama`. Dans ces trois cas, le lint vérifie les empreintes des deux fichiers avant de charger les règles.

## Documentation

- `BRIEF.md` — vision produit complète
- `CLAUDE.md` — règles Claude Code (V7.2)
- `CLAUDE-2.md` — Purama God Mode
- `task_plan.md` — phases P1→P11
- `progress.md` — état actuel
- `PATTERNS.md` — patterns réutilisables
- `ERRORS.md` — erreurs corrigées
- `handoff.md` — protocole reprise session

---

© 2026 SASU PURAMA — 8 Rue de la Chapelle, 25560 Frasne, France
TVA non applicable, art. 293 B du CGI
