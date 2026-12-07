# Repository Instructions

## Before work
1. Read `docs/source/Teste_Tecnico_Escoramento.pdf` when available and `docs/PROJECT_SCOPE.md`.
2. Read `docs/EXECUTION_BRIEF.md` for the current execution plan.
3. Read `.claude/ENGINEERING_BAR.md` and the relevant specialist profile.
4. Inspect the actual repository, working tree, dependencies, and existing conventions before proposing or changing implementation.

## Sources and precedence
- The supplied challenge PDF is authoritative for evaluator requirements and constraints.
- `docs/PROJECT_SCOPE.md` is a structured restatement; it does not override the PDF.
- Existing repository state and explicit candidate decisions must be inspected and preserved.
- Approved architecture decisions are recorded in `docs/architecture/`.
- `docs/EXECUTION_BRIEF.md` coordinates work but cannot silently change product requirements.
- `.claude/ENGINEERING_BAR.md` defines the shared quality standard.

When sources conflict or a material requirement is ambiguous, explain the conflict and request a decision. Do not silently resolve it by inventing a requirement.

## Working principles
- Keep the solution appropriate to the 4–6 hour exercise; do not over-engineer.
- The Architect recommends architecture and records material trade-offs; the candidate reviews and owns decisions they submit and must be able to explain them.
- Do not claim work, tests, integrations, research, or validation that were not actually performed.
- Preserve user changes. Never run destructive Git, database, cloud, or deployment operations without explicit authorization.
- Keep secrets and real personal data out of the repository.
- The final README must include the requested `Uso de IA` disclosure, including tools used and how generated output was reviewed and validated.
