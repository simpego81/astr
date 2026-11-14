---
description: Opens a new Software House AI operational cycle
---

# /open-cycle — Open a new operational cycle

You are executing the Software House AI `/open-cycle` command.

Problem statement provided by the user:

$ARGUMENTS

Follow the instructions in `software-house-ai/instances/claude-code/skills/open-cycle.md`, adapted as follows:

1. Check if `.swhouse/cycles/current.md` exists. If yes, respond:
   > "A cycle is already open. Close it with `/close-cycle` before opening a new one."
   Show the current cycle's problem statement.

2. Read `.swhouse/metrics/summary.yaml` and determine `next_cycle = total_cycles + 1`.

3. Create `.swhouse/cycles/current.md`:

```markdown
---
cycle: [NNN]
status: open
opened: [YYYY-MM-DD]
problem: "[problem statement]"
---
```

4. Execute Step 1 as the COORDINATOR agent (see `software-house-ai/agents/10-coordinator.md` for output format).
   Write the output to `cycles/current.md` under `## Step 1 — Coordinator`.

5. Inform the user:
   > "Step 1 complete. Cycle [NNN] is open. **End this session now.**
   > In the next session, open `cycles/current.md` and run Step 2 (Product Owner).
   > One step per session — this is the Time-Sliced Execution model."

   Do NOT auto-continue to Step 2. The session must end after Step 1.
