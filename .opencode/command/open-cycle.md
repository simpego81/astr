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

5. **Single-session execution (Owner derogation D-012-EXEC, see `AGENTS.md`).** Do NOT end the session
   after Step 1. Continue with the next step of the cycle's track (Step 2 for Tracks M/F/SA, Step 7 for
   Track S) in the same session, writing each step to `cycles/current.md` before starting the next, until
   the Arbiter's Step 12 decision. Stop early only on: an `ESCALATION TO OWNER`, a `PENDING_HUMAN` that must
   wait for the human, an Arbiter that cannot decide, or an Owner interruption — and in that case tell the
   user which step is next and why you stopped.

   For Steps 4, 5, 6 and 9, state at the top of the step whether it ran as a subagent or inline
   (independence is declared, not assumed).
