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

## Versioning Rule (Mandatory)
**You are responsible for versioning each phase of implementation. Do not leave versioning for the end of the project.**

### Mandatory development cycle rule
1. Consult the project scope and planning to identify implementation phases.
2. Work on one phase at a time.
3. Upon completing a phase, stop implementation and commit exclusively the files belonging to that phase.
4. Push immediately to `origin master`.
5. Confirm the commit hash and verify the remote received the update.
6. Only then start the next phase.

### Versioning rules
- Each phase must generate its own commit.
- Do not group multiple phases in a single commit.
- Do not accumulate changes for a single commit at the end.
- Do not use `git add .` indiscriminately.
- Do not include `node_modules`, build files, caches, credentials, or sensitive files.
- Use conventional commit messages.
- Do not use absence of global validation or final tests as justification to delay a phase checkpoint. Full project validation will happen later.

### Execution responsibility
You must execute Git commands directly via the terminal available in Claude Code.

If a Bash action is blocked by approval mode, request the necessary authorization. Do not skip the step, do not continue implementing, and do not claim a commit was made without evidence.

If commit or push fails, stop, present the actual error, and resolve the block before proceeding.

### Current situation
Before continuing development:
- Inspect the current Git state.
- Identify phases already represented by existing files.
- Make separate commits for phases already sufficiently delimited in current work.
- Do not rewrite functionality just to produce commits.
- Do not discard existing changes.

**Completion criterion for each phase: phase implementation finished, commit created, push executed, and hash confirmed. Without this, the next phase does not begin.**
