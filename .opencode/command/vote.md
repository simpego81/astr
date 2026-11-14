---
description: Records a reputation vote for an intervention
---

# /vote — Record a reputation vote

You are executing the Software House AI `/vote` command.

Arguments provided by the user:

$ARGUMENTS

Expected format: `[operator-id] [step-number] [score] "[rationale]"`

Follow the instructions in `software-house-ai/instances/claude-code/skills/vote.md`:

1. Parse all four parameters (operator-id, step number 1-12, score 1-10, rationale).
   If any are missing or invalid, prompt for them:
   > "Please provide: operator-id, step number (1-12), score (1-10), and a one-sentence rationale."

2. Validate the score is between 1 and 10 and that the rationale is non-empty
   (votes without rationale are not counted per the reputation protocol).

3. Determine the current cycle number from `.swhouse/cycles/current.md` (if open)
   or from the most recent archive.

4. Read `.swhouse/reputation/history/cycle-NNN.yaml` (create it if it does not exist).

5. Append the vote:
   ```yaml
   - operator: [operator-id]
     step: [step-number]
     role: [role name for that step]
     votes:
       - voter: [current agent role]
         score: [score]
         rationale: "[rationale]"
   ```

6. Recompute the `aggregate_score` for this intervention (mean of all votes).

7. Confirm:
   > "Vote recorded: [operator-id] Step [N] — Score [score]/10. Current aggregate: [aggregate]/10 ([N] votes)."

Note: an operator cannot vote on their own intervention.
