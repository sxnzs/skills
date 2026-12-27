# Variant prototypes

Use when candidates should be compared in place rather than as isolated mockups.
An empty route makes every variant look fine; real surroundings expose problems.

- Mount variants in the real surface that will host the result, keeping its
  data loading, navigation and auth; only the part under question changes. On
  the web, add a prototype-named route only when no host page exists, following
  the project's routing convention.
- Select the variant with a URL parameter such as `?variant=b`, or a launch or
  debug flag in a native app, so each one is shareable and survives reload.
- Add a small switcher that is visibly not part of the design: previous and next
  controls with the current label, and arrow keys that ignore focused inputs and
  editable regions. Exclude it from production builds.
- Each variant answers the named axis. Two or three usually suffice; beyond
  about five the differences blur. If two drafts converge, redo one under an
  explicit constraint.
- Let variants own their layout; share only stable chrome. Send mutating
  requests to stubs unless the backend is the question.
- Expect hybrid answers ("B's header with C's list") and record exactly which
  parts were chosen.

When the choice is made, record it and why. If implementation is requested,
fold the chosen design into production code written to normal standards and
remove the switcher and losing variants from the main line, keeping them
reconstructable on a throwaway branch or as recorded artifacts; otherwise end
with the recorded decision and requested handoff.
