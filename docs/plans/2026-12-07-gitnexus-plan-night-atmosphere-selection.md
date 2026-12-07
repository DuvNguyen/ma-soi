# GitNexus Plan: Night Atmosphere and Target Selection

- **Category / depth:** Feature, standard (compact).
- **Pinned HEAD:** `3bfc20706405660820e4893cd03dbd218d32f283`.
- **GitNexus freshness:** analyzer refresh was attempted, but CLI status continued to report the old index/incremental-in-progress. Graph evidence is source-weighted; index was 3 commits behind at inspection.
- **Goal:** Make night gameplay feel more ominous and visually cohesive while preserving legibility, mobile interaction, and reduced-motion preferences.

## 1. Acceptance criteria
1. Night background gains restrained edge-fog/vignette ambience; day artwork and transition remain intact.
2. Selected night targets read as deliberate wax/seal marks with clear name contrast, variant identity, focus, and touch feedback.
3. Existing role portrait gets a restrained brass/blood frame treatment.
4. Prominent emerald/teal/cyan night accents become antique brass, muted moss, or dried blood.
5. Reduced-motion preference suppresses added motion; no game state or selection behavior changes.

## 2. Evidence and decisions
- [verified] `src/index.css:244-265` already switches day/night artwork through `data-phase`; the fixed background pseudo-element is non-interactive.
- [verified] `src/index.css:395-425` scopes night target styles with `data-seat-skin='night'`; selected/protect/wolf variants already have distinct bases.
- [verified] `src/components/night/NightStepHeader.jsx:98-121` already renders the current role image in a framed thumbnail.
- [verified] `src/index.css:103-111` already honors reduced motion globally.
- [GitNexus] `PlayerSeatCard` impact is CRITICAL: used by voting, sheriff succession, player grid, and target selection. Do not edit its component logic; keep the selection treatment CSS-scoped to the night skin.
- [GitNexus] `NightStepHeader` impact is LOW (direct caller: `NightPhaseView`). The graph index is stale, so treat this as navigation evidence only.

## 3. Proposed changes
1. Add a pointer-transparent, low-opacity edge-fog layer to the app background and a slow, subtle opacity drift; keep it behind content and disabled under reduced motion.
2. Refine selected night-seat styles into a dark wine wax seal with a fine antique-gold edge and a small seal-like inset highlight; retain protect/wolf distinction and readable names. Add restrained pressed-state feedback for touch.
3. Add a class to the existing role portrait frame and style it with brass corners / dried-blood shadow.
4. Scope overrides to night-phase semantic emerald/teal/cyan utility tokens, mapping status text, surfaces, and borders to muted moss/brass/wine; leave daytime palette unchanged.

## 4. Constraints and risks
- Do not alter `PlayerSeatCard` selection logic, accessibility attributes, or shared component API.
- Fog must not intercept input or reduce text contrast; keep it subtle and behind content.
- Preserve current role images and phase background assets.
- CSS utility overrides must be limited to `.grimoire-app[data-phase='night']`.

## 5. Implementation sequence
1. Add phase-scoped atmosphere and reduced-motion-safe animation in `src/index.css`.
2. Add only a presentational class to the existing portrait frame in `NightStepHeader`; style it in CSS.
3. Add night-only seal/touch styling and subdued status-token overrides in CSS.
4. Build, inspect the diff, run GitNexus change detection, and review affected flows.

## 6. Verification
- `npm run build`
- `git diff --check`
- `BUN_INSTALL=/tmp/werewolf-bun-install bunx gitnexus@1.6.12 detect-changes --scope all --repo .`
- Tests are not planned for this CSS/presentation-only change.

## 7. Assumptions / open questions
- “Scarier” means restrained atmospheric tension, not jump scares, audio, or increased visual noise.
- Existing portrait artwork is sufficient; no new generated art is required for this pass.

## 8. Implementation context

```yaml
implementation_context:
  task_summary: 'Add restrained gothic ambience and improve night target selection styling without changing game behavior.'
  acceptance_criteria:
    - 'Night-only edge atmosphere remains behind content and respects reduced motion.'
    - 'Selected target seats read clearly as wax-seal selections with distinct protect/wolf variants.'
    - 'Existing role portrait receives a cohesive antique frame accent.'
    - 'Night-only neon status accents shift to muted gothic colors.'
    - 'No shared seat-card behavior or daytime styling changes.'
  evidence_provenance:
    schema_version: 2
    head_commit: '3bfc20706405660820e4893cd03dbd218d32f283'
    generated_plan_path: 'docs/plans/2026-12-07-gitnexus-plan-night-atmosphere-selection.md'
    global_dirty_digest:
      algorithm: 'sha256'
      canonicalization: 'gitnexus-evidence-provenance-v2 NUL-framed UTF-8 records'
      value: '0a9c85780067d9afcd0764f307b60891e3cee927ee11eaeb5ec7826d10fd82cd'
    cited_path_manifest:
      - path: 'src/components/night/NightStepHeader.jsx'
        object_kind: {head: regular, index: regular, worktree: regular, untracked: absent}
        state: clean
        rename_from: null
        rename_to: null
        head_digest: 'sha256:76eeb6dc688d4bc7f16f451f3c3e5974aec7960397c416aa355c36e10ddaca84'
        index_digest: 'sha256:76eeb6dc688d4bc7f16f451f3c3e5974aec7960397c416aa355c36e10ddaca84'
        worktree_digest: 'sha256:76eeb6dc688d4bc7f16f451f3c3e5974aec7960397c416aa355c36e10ddaca84'
        untracked_digest: absent
      - path: 'src/index.css'
        object_kind: {head: regular, index: regular, worktree: regular, untracked: absent}
        state: clean
        rename_from: null
        rename_to: null
        head_digest: 'sha256:6fc6d689de74c576977d05fb5734f1519f1cd8b1fbb42e9f7a905309b273baf0'
        index_digest: 'sha256:6fc6d689de74c576977d05fb5734f1519f1cd8b1fbb42e9f7a905309b273baf0'
        worktree_digest: 'sha256:6fc6d689de74c576977d05fb5734f1519f1cd8b1fbb42e9f7a905309b273baf0'
        untracked_digest: absent
  primary_symbols:
    - symbol: 'NightStepHeader'
      file: 'src/components/night/NightStepHeader.jsx'
      lines: '98-121'
      role: 'Attach a presentational class to the existing role portrait frame.'
    - symbol: 'Night target seat styles'
      file: 'src/index.css'
      lines: '395-425'
      role: 'Add scoped seal selection treatment without shared component changes.'
  related_symbols:
    - symbol: 'PlayerSeatCard'
      relationship: 'rendered by PlayerSeatPicker'
      relevance: 'CRITICAL shared impact; CSS-only night skin boundary.'
  execution_path:
    - 'App sets data-phase on the root.'
    - 'CSS selects night artwork and adds a non-interactive atmosphere layer.'
    - 'Night pickers render the shared seat card with the night skin.'
    - 'NightStepHeader renders the current role image.'
  pdg_constraints: []
  files_to_modify:
    - file: 'src/index.css'
      symbols: ['.grimoire-app', '.grimoire-seat[data-seat-skin=night]']
      intended_change: 'Atmosphere, night-only seal state, portrait frame, subdued status colors.'
    - file: 'src/components/night/NightStepHeader.jsx'
      symbols: ['NightStepHeader']
      intended_change: 'Add a presentation-only class to the existing role portrait frame.'
  tests: []
  verification_commands:
    - 'npm run build'
    - 'git diff --check'
    - 'BUN_INSTALL=/tmp/werewolf-bun-install bunx gitnexus@1.6.12 detect-changes --scope all --repo .'
  assumptions:
    - 'The existing role art is enough for this pass; no generated asset is required.'
    - 'Atmospheric movement should be subtle and disabled by reduced-motion preferences.'
  open_questions: []
  avoid:
    - 'Do not edit PlayerSeatCard logic or its shared API.'
    - 'Do not change game rules, state, or daytime palette.'
    - 'Do not add audio, jump scares, or tutorial text.'
```
