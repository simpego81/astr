---
type: pattern
id: P-029-CHANNELCANFAIL
cycle: 029
date: 2026-12-08
title: "When a test asserts EQUALITY across engines/machines, first make the SAME test assert INEQUALITY with the unfixed path (positive control)"
---

# The pattern

A test that only ever reports "identical" is a test of the *channel*, not of the property. Before believing
an all-equal result, run the **same** harness on the path that is **supposed to differ** and require it to
differ. If it does not, the harness is broken (E-2501), and the "identical" result is worthless.

# Where it was born (cycle 029, `exact-v1`)

The claim: the engine is bit-identical across V8 / SpiderMonkey / JavaScriptCore after adopting `exact-v1`.
The harness (`evidence-029/crossengine.mjs`) runs the integrated engine in three real engines and compares a
state fingerprint. Its **positive control** is the *same page* with the cycle-022 engine (native `Math.*`):
that must diverge on WebKit. It does (`nativeExp !=Node`, `nativeCbrt !=Node`); the shipped path does not.

# The trap it caught (E-2901)

The first version of the control ran a **trajectory** (N=1000, gamma=0.5) and expected the native path to
differ. It did **not**: for that particular argument the native `exp`/`cbrt` happened to agree, so the
control was **inconclusive**, not proof. The fix was to measure the **channel directly** (the two functions
over 20,000/6,000 inputs, not one trajectory), where divergence is guaranteed on WebKit.

# Reusable rule

- Equality test -> add a control that MUST be unequal; fail if the control is equal.
- Prefer the **direct channel** (the functions/bytes) over a downstream aggregate (a hash of a trajectory):
  an aggregate can hide a broken channel behind coincidental agreement.
- State the control's expected direction in the output (here: "native diverges, exact does not").

# Cross-references

K-2501 / K-2801 (cross-engine determinism), error E-2501 ("verify the measurement channel before believing
the number"), error E-2901 (this cycle's inconclusive first control), D-029-EXACTV1.
