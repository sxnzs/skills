# Garden within the active change

Use when the user asks to clean up as you go or the project already requests
it. An edit is not by itself permission to refactor neighboring code.

1. Identify the lines this task owns. Exclude unrelated staged, unstaged and
   generated work. If you can't separate another author's changes from yours,
   leave that area alone.
2. In the touched logic, remove an obsolete branch, reuse an existing
   operation or eliminate state that no longer needs synchronization. Keep
   the error, resource and public behavior intact. Preserve comments that
   explain a constraint the code cannot express.
3. If replacing a pattern, finish the in-scope uses together. Don't copy
   a workaround or hide a warning. If a safe fix needs a wider migration,
   report that follow-up rather than expanding the task.
4. Inspect the resulting diff and run the affected project checks. Separate
   the cleanup from the requested behavior in the report. If no clear
   improvement fits, make no extra edit.

Example: while changing one parser, delete the duplicate normalization you
made unnecessary there. Don't rewrite the other importers. If that
normalization mistake recurs, add one focused test or type constraint first;
suggest a repository-wide rule only when local checks cannot catch it.
