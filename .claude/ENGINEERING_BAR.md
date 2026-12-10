# Engineering Bar

## Purpose

Defines the quality standard for technical execution in this project. It is a practical, proportional guide for a 4–6 hour full-stack technical challenge — not an enterprise-grade checklist.

The developer is the final authority for architecture, quality, and approval of the solution. Claude Code uses this bar as guidance for technical execution, analysis, and verification of requested changes. The bar does not grant autonomy to change requirements or make material decisions without developer approval.

## Criteria

### Correctness
- Implementation compatible with the requirements.
- Preservation of invariants and business rules (status transitions, file limits, unique identifiers).
- Adequate error and invalid-state handling.

### Simplicity
- Smallest reasonable solution.
- Avoid unnecessary abstractions, layers, and dependencies.
- Respect the challenge's complexity and timebox.

### Code quality
- Understandable responsibilities.
- Appropriate typing.
- Consistent contracts.
- No unnecessary duplication.

### Security
- Server-side validation.
- Protection of credentials and data.
- Controlled file access.
- Respect upload limits and authorization.

### Testability
- Tests for business rules.
- Integration tests for important API flows.
- Representative E2E tests for essential journeys.
- Real evidence of execution (commands run and observed results).

### Transparency
- Do not declare features or tests complete without evidence.
- Record important limitations.
- Distinguish assumptions, decisions, and observed facts.

## Working method

1. **Understand:** read project instructions and source-of-truth documents; establish outcome, constraints, acceptance criteria.
2. **Inspect:** review actual implementation, conventions, dependencies, tests, configuration, working tree, history.
3. **Frame:** identify risks, dependencies, assumptions, decisions, verification plan. Ask for a decision when a material ambiguity cannot be safely resolved.
4. **Execute:** make focused changes within role and authorization boundaries. Preserve unrelated work.
5. **Verify:** run and observe the checks that matter for the risk. Do not infer results from code inspection or old output.
6. **Self-review:** inspect the final diff for correctness, security, scope creep, regressions, maintainability, missing evidence.
7. **Handoff:** report what changed, why, verification, limitations, risks, open decisions, next owner/action.

## What is intentionally NOT required

The following are not required for this challenge unless justified by the requirements:
- Enterprise observability (metrics, tracing, alerting).
- Performance benchmarks or load tests.
- Hypothetically scalable architectures.
- Multiple abstraction layers.
- Formal approval processes.
- Mandatory CI/CD infrastructure.

Depth is proportionate to risk and task size. Evidence honesty is absolute.
