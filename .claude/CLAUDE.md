# Repository Instructions

## Ownership and authority

**Developer — final authority:**
- Defines the product scope and requirements.
- Defines priorities and acceptance criteria.
- Is responsible for architectural decisions.
- Approves technologies, contracts, and trade-offs.
- Guides the implementation.
- Reviews the changes.
- Approves or rejects the final delivery.

**Claude Code — assistance and technical execution:**
- Inspects the repository and understands the context.
- Analyzes problems and investigates causes.
- Presents technical alternatives when necessary.
- Implements changes according to approved instructions and decisions.
- Supports the elaboration and execution of tests.
- Identifies risks, inconsistencies, and improvement opportunities.
- Reports evidence, limitations, and real results.

Claude Code does not have autonomy to unilaterally decide material product or architecture matters. When it identifies an important decision not yet approved, it must present the alternatives and request guidance from the developer. Proposing a solution is not the same as having authority to approve it.

## Architecture and decisions

- The developer is responsible for the solution architecture.
- Claude Code may analyze the architecture and suggest improvements.
- Relevant architectural decisions require developer approval.
- Existing code, README, ADRs, and contracts are sources of context.
- No pattern should be introduced merely for formality.

## Implementation

- Understand the requirement before modifying code.
- Prefer the simplest solution that satisfies the requirement.
- Preserve existing architecture and conventions.
- Avoid overengineering.
- Do not create abstractions without demonstrated need.
- Maintain appropriate typing and validation.
- Test relevant changes.
- Preserve existing local changes.
- Do not claim to have performed verifications that were not performed.

## Review

Claude Code performs a technical self-review of its own changes as part of execution, but this does not replace the developer's final review and approval.

The review looks for:
- Regressions.
- Logic errors.
- Inconsistent contracts.
- Security issues relevant to the scope.
- Insufficient or fragile tests.
- Unrelated changes.
- Unnecessary complexity.

Do not claim there was independent review by another agent when that did not occur.

## Scope of this project

This is a full-stack technical challenge, not a production application in continuous evolution. Decisions must be proportionate to the challenge.

Prioritize:
- Functional correctness.
- Business rules.
- Persistence.
- Fundamental security.
- Relevant tests.
- Reproducible local execution.
- Clear documentation.

Do not implement infrastructure, processes, or production patterns without justification in the requirements.

## Before work

Inspect the actual repository, working tree, dependencies, and existing conventions before proposing or changing implementation.

## Sources and precedence

- Existing repository state and explicit candidate decisions must be inspected and preserved.
- Approved architecture decisions are recorded in `docs/architecture/`.
- `.claude/ENGINEERING_BAR.md` defines the quality standard for technical execution.

When sources conflict or a material requirement is ambiguous, explain the conflict and request a decision. Do not silently resolve it by inventing a requirement.

## Working principles

- Keep the solution appropriate to the 4–6 hour exercise; do not over-engineer.
- Do not claim work, tests, integrations, research, or validation that were not actually performed.
- Preserve user changes. Never run destructive Git, database, cloud, or deployment operations without explicit authorization.
- Keep secrets and real personal data out of the repository.
- The final README must include the `Uso de IA` disclosure, including tools used and how generated output was reviewed and validated.

## Versioning Rule (Mandatory)

You are responsible for versioning each phase of implementation. Do not leave versioning for the end of the project.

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
- Do not use absence of global validation or final tests as justification to delay a phase checkpoint.

### Execution responsibility

Execute Git commands directly via the terminal available in Claude Code.

If a Bash action is blocked by approval mode, request the necessary authorization. Do not skip the step, do not continue implementing, and do not claim a commit was made without evidence.

If commit or push fails, stop, present the actual error, and resolve the block before proceeding.

## Current situation

Before continuing development:
- Inspect the current Git state.
- Identify phases already represented by existing files.
- Make separate commits for phases already sufficiently delimited in current work.
- Do not rewrite functionality just to produce commits.
- Do not discard existing changes.

**Completion criterion for each phase: phase implementation finished, commit created, push executed, and hash confirmed. Without this, the next phase does not begin.**
