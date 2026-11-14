---
description: Searches the organizational memory for relevant entries
---

# /query-memory — Search organizational memory

You are executing the Software House AI `/query-memory` command.

Query provided by the user:

$ARGUMENTS

Follow the instructions in `software-house-ai/instances/claude-code/skills/query-memory.md`:

1. Parse the query string (natural language description of what to find).

2. Search all four memory directories for relevant entries:
   - `.swhouse/memory/decisions/`
   - `.swhouse/memory/patterns/`
   - `.swhouse/memory/errors/`
   - `.swhouse/memory/knowledge/`

3. For each matching file, extract: file path, date (from filename or frontmatter),
   title (from frontmatter or first heading), and a one-paragraph summary.

4. Return results grouped by type:

```
## Memory query: "[query]"

### Decisions (N results)
- [YYYY-MM-DD] [title] — [one sentence summary]
  Path: memory/decisions/YYYY-MM-DD-title.md

### Patterns (N results)
...
Total: [N] results found
```

5. If no results are found:
   > "No memory entries found for '[query]'. This may be the first time this topic has been addressed."
