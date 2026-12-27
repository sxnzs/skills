# Whole-repository transformation

Use only for an explicit repository-wide request. A plan may describe these
phases without executing them. Never run this across a home directory,
collection of projects, archive or unrelated checkout.

## Phase 0: establish a trustworthy baseline

1. Confirm the target root, branch and ownership. Require a clean starting
   tree for a new transformation and an isolated work branch. Don't stash,
   discard, commit or move the user's changes to get there; if the tree is
   dirty or no isolated branch is possible, report the state and ask before
   proceeding.
2. Inspect build configuration and CI. Run the project's actual build,
   type, lint and test gates. Record revision, commands, exit statuses and
   known coverage gaps. Stop on failure or an unavailable required gate.
   A broken baseline is a separate repair.
3. Identify recurring violations and affected consumers. Record paths and
   baseline measurements, not just totals. See [tool checks](tool-checks.md)
   when results come through a wrapper. A sample can locate a problem but
   cannot prove a migration complete.

## Rules for each phase

Propose the scope, exclusions, rollback and gate. Get approval for that
phase before changing files. Don't ask twice for a phase already explicitly
approved. A phase that doesn't apply needs a reason, not invented work.

After each phase, run its gate. Keep a short checkpoint in the project's
existing work notes or agreed artifact location: branch, base revision,
phase, changed paths, commands, results, evidence and next approval needed.
On resume, distinguish checkpointed work from unrelated edits. Recheck any
invalidated evidence. Stop on drift, failed gates or missing permission.
Don't relax checks or hide violations to advance.

## Five phases

1. **Boundaries.** Map a real dependency that must not cross layers. Make
   ownership explicit with the smallest change the language supports.
   Prefer existing visibility or import rules to a folder shuffle. Gate:
   a disposable forbidden dependency fails, a valid one passes, the real
   graph and build are clean.
2. **Recurring mistakes.** Pick a demonstrated misuse, supply an approved
   alternative and make the rule explain the correction. Migrate all agreed
   callers together, including registrations and generated entry points as
   applicable. Gate: compare the original caller inventory to the migrated
   paths, confirm no unexplained uses remain and run lint and type checks.
3. **Pruning.** Remove dead paths only after checking public consumers,
   dynamic lookup and lifecycle obligations. Preserve comments that explain
   non-obvious constraints. Gate: exercise affected behavior, run dead-code
   checks where available and pass the full suite.
4. **Runtime proof.** Use the [verification loop](verification-loop.md) for
   at least one real user path and a feature-map entry for each feature this
   phase touches. Leave inspectable evidence. Gate: run twice from clean
   fixtures, inspect both outputs and verify cleanup. An exit code alone
   doesn't prove an artifact is usable.
5. **Instructions.** Remove only advice now enforced by demonstrated checks.
   Retain intent, project-specific exceptions, authorization boundaries and
   working command pointers. Gate: follow the revised instructions from a
   cold start and rerun the baseline checks.

Report the before/after evidence, unresolved exceptions and any phases not
reached. Keep changes local unless delivery was explicitly authorized.
