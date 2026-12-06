# Clean Code Rule

Adapted from Robert C. Martin's *Clean Code* principles for JavaScript / React / domain-driven codebases.

> "Code is clean if it can be read, and enhanced by a developer other than its original author." — Grady Booch

## Core Guardrail
These are design heuristics, not universal language rules or authority to change behavior. Follow the actual repository conventions; exceptions versus result types, nullability, argument counts, and test cadence depend on the language and task. Preserve necessary rationale, security, and license comments. Refactor only within scope and verify the relevant behavior.

## When to Use
- **Writing new code**: To keep modules readable, modular, and maintainable from the start.
- **Reviewing changes**: To give constructive, principle-based feedback.
- **Refactoring**: To remove code smells without altering behavior.

---

## 1. Meaningful Names
- **Use Intention-Revealing Names**: `elapsedTimeInDays` instead of `d`.
- **Avoid Disinformation**: Don't name a `Map` or `Set` as `playerList`.
- **Make Meaningful Distinctions**: Avoid redundant pairs like `PlayerData` vs `PlayerInfo`.
- **Use Pronounceable & Searchable Names**: Avoid cryptic abbreviations like `genymdhms`.
- **Class / Type Names**: Use domain-meaningful nouns (`WerewolfGame`, `Player`). Avoid vague suffixes (`Manager`, `Data`, `Info`, `Helper`) unless they match an established repo pattern.
- **Function / Method Names**: Use clear action verbs (`resolveNightPhase`, `lynchPlayer`, `isWolfPlayer`).

## 2. Functions
- **Cohesive, Shallow Functions**: Keep functions focused on one responsibility with shallow nesting and early returns. Prefer a readable cohesive flow over splitting into tiny single-use micro-helpers that scatter logic.
- **Do One Thing**: Each function should have a clear, single purpose.
- **One Level of Abstraction**: Don't mix high-level domain flow with low-level formatting, regex, or DOM details.
- **Arguments**: Keep parameter lists small (1–3). When a function needs several related inputs or optional flags, group them into a single documented options or context object (e.g., `options = { forceOverride, skipWinCheck }`).
- **Contained Side Effects**: Separate pure domain/calculation logic from I/O, storage, and UI state mutations. When side effects are required (React hooks, persistence, diary logs), keep them explicit, localized, and easy to trace—never mutate unrelated shared state.

## 3. Comments
- **Don't Comment Bad Code—Rewrite It**: Extract well-named helpers or predicates instead of explaining confusing expressions.
- **Explain Yourself in Code**:
  ```js
  // Avoid
  // Check if player can duel
  if (p.isAlive && !p.hasUsedKnightDuel && getPlayerRole(p)?.id === 'ki-si') ...

  // Prefer
  if (canKnightDuel(p)) ...
  ```
- **Good Comments**: Non-obvious *why* (rule edge cases, ordering constraints), legal/license notices, regex intent, or `TODO`s.
- **Bad Comments**: Redundant restatements of *what* the code does, misleading/stale comments, noise, or position markers.

## 4. Formatting
- **The Newspaper Metaphor**: High-level entry points and orchestration at the top; lower-level helpers below.
- **Vertical Density**: Keep related lines grouped together; separate distinct logical blocks with a single blank line.
- **Distance**: Declare variables close to where they are used.
- **Indentation**: Keep nesting shallow using early returns and guard clauses.

## 5. Objects and Data Structures
- **Data Abstraction**: Hide internal state representation behind methods/helpers (`player.isWolf()`, `player.clone(...)`).
- **Law of Demeter**: Avoid reaching deep into nested internals (`a.getB().getC().doSomething()`).
- **Plain Data / DTOs**: Use plain objects for serialized payloads (`toJSON()` / `fromJSON()`) and keep domain behavior on model classes or dedicated utilities.

## 6. Error Handling
- **Explicit Failure Modes**: Follow the codebase's error convention. Use exceptions for unexpected/unrecoverable failures, and explicit result objects (`{ success: false, reason }`) or typed `null`/`undefined` for expected domain outcomes—never swallow errors silently or return ambiguous magic values (`-1`, `false` on a non-boolean query).
- **Validate Early**: Guard invalid inputs at boundaries before mutating state.

## 7. Unit Tests
- **Test Discipline**:
  - **Bugfixes & new features**: Add or update a focused test that fails before the fix/feature and passes after.
  - **Refactors**: Keep existing tests green throughout; add characterization tests first if the refactored area lacks coverage.
- **F.I.R.S.T. Principles**: Fast, Independent, Repeatable, Self-Validating, Timely.

## 8. Classes & Modules
- **Single Responsibility (SRP)**: Keep classes and modules focused on one cohesive area of responsibility.
- **The Stepdown Rule**: Organize functions so the file reads like a top-down narrative.

## 9. Smells and Heuristics
Watch out for:
- **Rigidity**: Hard to change without cascading edits.
- **Fragility**: Breaking unrelated behavior when changing one rule.
- **Immobility**: Logic locked inside UI components instead of reusable domain/util functions.
- **Viscosity**: Workarounds being easier than doing it cleanly.
- **Needless Complexity / Repetition**: Duplicated logic that should be a shared helper or data-driven mapping.

---

## Implementation Checklist
- [ ] Is each function cohesive, with shallow nesting and one level of abstraction?
- [ ] Are multi-option parameters grouped cleanly instead of long positional lists?
- [ ] Are names searchable, intention-revealing, and free of vague filler words?
- [ ] Are failure modes explicit and consistent with the repo's conventions?
- [ ] Are side effects localized and separated from pure logic where practical?
- [ ] Do focused tests verify the behavior (new/failing-first for fixes, green-throughout for refactors)?
