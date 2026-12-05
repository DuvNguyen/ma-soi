# Session Handover — AI Prompt & Usage Guide

Use the prompt below when starting a new AI session so the assistant reads [SESSION_HANDOVER.md](file:///projects/werewolf/docs/SESSION_HANDOVER.md) efficiently without wasting tokens.

## Copy-Paste Prompt

```markdown
Read `docs/SESSION_HANDOVER.md` to catch up on the project state, following these strict rules:

1. **Token-Saving Reading Rule**:
   - Only read the **first ~60–100 lines** of `docs/SESSION_HANDOVER.md` first (the latest session is always placed at the top).
   - Do **NOT** read the entire file upfront.
   - Only read additional lines in small chunks if you need older historical context or detect that the relevant logic/context is cut off.

2. **Purpose & How We Use It**:
   - `docs/SESSION_HANDOVER.md` is our persistent cross-session memory: it tracks recent architecture decisions, bug fixes, design rules, and what was verified.
   - Use the latest section as your starting context, verify current git branch/status if needed, and continue from there.

3. **Strict Update Rule**:
   - **NEVER** update `docs/SESSION_HANDOVER.md` automatically on your own.
   - Only update it when I explicitly ask you to, **or ask for my permission first** before making any handover edits.
```

## How to Use
- **Start of a new session**: Paste the prompt above (or say *"read the handover"* if the rule is already loaded).
- **End of a session / milestone**: When you want the handover updated, explicitly tell the AI (e.g., *"update the handover"*), or the AI will ask you before editing [SESSION_HANDOVER.md](file:///projects/werewolf/docs/SESSION_HANDOVER.md).
