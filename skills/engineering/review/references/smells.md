# Design smells

A fallback vocabulary for the standards lens when the repository documents
little. Each smell is a possible problem: report it as "possible <smell>" with
the hunk and a one-line repair, never as a defect on its own. A documented
repository rule overrides any of them, and anything a linter or formatter
already enforces is skipped. Report a smell only when the change introduces or
worsens it.

- **Unclear name**: the name does not say what the thing does or holds; rename
  it to what it does or holds. If no honest name exists, the design is probably
  muddled.
- **Duplicated logic**: the same shape appears in several hunks or files of the
  change; extract it once.
- **Feature envy**: a function mostly works with another object's data; move
  the behavior to that data's owner.
- **Data clump**: the same few values travel together through signatures;
  group them into a type.
- **Primitive obsession**: a string or number stands in for a domain concept
  with its own rules; introduce a small type for the concept.
- **Repeated conditional**: the same switch on the same kind recurs; replace it
  with one table or dispatch point.
- **Shotgun surgery**: one logical change forces scattered edits; gather what
  changes together into one place.
- **Divergent change**: one module is edited for several unrelated reasons;
  split it along those reasons.
- **Speculative generality**: parameters, hooks or layers for needs no
  requirement mentions; inline them until a real need appears.
- **Message chain**: callers walk `a.b().c().d()` and depend on structure they
  should not know; hide the walk behind one method on the entry object.
- **Middle man**: a layer that only forwards calls; collapse it or inline the
  forwarding.
- **Refused bequest**: an implementer ignores or overrides most of what it
  inherits; replace inheritance with composition.

Names follow Martin Fowler, *Refactoring*, chapter 3, as used in Matt Pocock's
review baseline.
