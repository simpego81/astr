---
description: Closes the current cycle, updates reputation, archives the record
---

# /close-cycle — Close the current operational cycle

You are executing the Software House AI `/close-cycle` command.

Follow the instructions in `software-house-ai/instances/claude-code/skills/close-cycle.md`:

1. Read `.swhouse/cycles/current.md`. If it does not exist, respond:
   > "No open cycle found."

2. Check that all 12 steps are present and that Step 12 contains a decision
   (ACCEPTED/REJECTED/DEFERRED/ESCALATED). If not:
   > "The cycle is incomplete. Complete all 12 steps before closing."

3. Update the frontmatter of `current.md`:
   ```yaml
   status: closed
   closed: [YYYY-MM-DD]
   ```

4. Determine the cycle number N from the frontmatter.

5. Write the file to `.swhouse/cycles/archive/cycle-[NNN].md`.

6. Read reputation nominations from Step 11 of the cycle. For each nomination:
   - Record the vote in `.swhouse/reputation/history/cycle-NNN.yaml`
   - Update the operator's entry in `.swhouse/reputation/scores.yaml`

7. Update `.swhouse/metrics/summary.yaml`:
   - Increment `total_cycles`
   - Update `cycles_by_status` based on the Arbiter's decision
   - Update `memory_entries` counts

8. Delete `.swhouse/cycles/current.md`.

9. Confirm to the user:
   > "Cycle [NNN] closed. Decision: [ARBITER DECISION]. Archive: `.swhouse/cycles/archive/cycle-NNN.md`"
   > "Commit the updated `.swhouse/` to git to share organizational state."
