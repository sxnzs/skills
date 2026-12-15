# Local lint policy

Inspect the actual lint configuration, package versions and repository
scripts. A convention about service names, schema declarations or where to
run an Effect isn't necessarily a framework requirement. Do not assume an
external custom lint pack is installed or available.

Before proposing a rule, show a failing example, a valid counterexample and
the narrowest scope that distinguishes them. For runtime boundaries, allow
application entry points and test drivers to run effects. Check for false
positives in adapters. Run the existing linter and type checker before
claiming enforcement. Don't introduce a new preset without approval.
