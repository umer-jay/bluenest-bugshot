# Capture measurement redesign plan

_Status: Implemented; fixed verification attempt finished on 2026-12-08. Acceptance remains
Inconclusive. [Execution outcome](../spikes/capture/REDESIGN-RESULTS.md). The original planned protocol
below is preserved; proposed criteria do not amend the frozen SPEC._

**Outcome:** one reproducible acceptance report that distinguishes time blocking the page, deferred
observation work and actual page responsiveness. It must end with Proceed, Redesign or Inconclusive,
with evidence. Keep capture integration held until the applicable checks pass.

This redesign concerns measurement, not the capture feature or product scope. Frozen
[SPEC S-11.2](SPEC.md#311-quality-and-limits) still requires normal client behavior/no visible
slowdown. The existing prototype p95 <200 µs target is retained as a separate recorded requirement;
this plan does not silently reinterpret it or retroactively pass previous results.

## 1. Freeze the measurement contract

Create one machine-readable run schema and a human-readable metric definition before changing the
runner. Name each boundary, unit, aggregation and exclusion:

| Output | Boundary | Report | Limit on interpretation |
|---|---|---|---|
| Synchronous interception | Immediately before calling fetch/XHR wrapper to its immediate return/throw | Native and captured p50/p95, sample count and precision | Includes native invocation cost; subtraction of two p95s is not p95 overhead |
| Completed observation | Whole controlled block through caller consumption and observer flush | Paired native/captured elapsed mean per call and distribution of block deltas | Includes scheduling/stream effects; not CPU or per-request total p95 |
| Deferred capture work | Request-body cloning, response observation and sanitization | Completion latency, work counts, peak readers, omissions and drain result | Must remain visible even if interception is fast |
| Report/persistence | Explicit report/export and page snapshot operations | Elapsed distributions, output size and page responsiveness during operation | Previously excluded from the request metric |
| Real-page responsiveness | Trusted input through its resulting page update; error/cart checks | Paired session summaries and session-level uncertainty | Two-frame probes are a limited proxy, not field INP |

Keep the old segmented elapsed statistic under its literal name as a diagnostic. It cannot alone
certify wrapper overhead or CPU cost. Record clock resolution, visibility, source hashes, browser,
workload and all failures in every result. Do not pool native I/O waits with CPU attribution.

**Specific unresolved contract:** does the prototype 200-µs target cover synchronous interception or
all capture processing? Show this explicitly in the report header until resolved. A small
synchronous p95 or batch mean cannot clear the original target by changing its meaning. Recommend
separate blocking and completion budgets; adopting that interpretation would be an explicit target
clarification, not an automatic consequence of this plan. S-11.2 is unchanged either way.

Deliverable: schema, metric definitions and a proposed target mapping, with no hidden exclusions.

## 2. Implement and validate the runner

Extend the existing research harness, using the current collector unchanged initially. Reuse
[the completed balanced control](../spikes/capture/MEASUREMENT-REVIEW.md); do not repeat it merely to
produce another passing sample.

- Separate measurement collection from report generation so reporting does not contaminate a
  request-stage profile. Retain per-block data and errors before generating summaries.
- Retain whole-block two-endpoint timing, balanced pair order and native bypass. Add explicit
  report/persistence blocks and bounded reader/concurrency measurements.
- Validate the harness with deliberately inserted known delay, expected rejections and a failed
  body read. A delayed observer must raise completion cost even when synchronous return is fast.
  A reporting delay must appear in reporting metrics. A missing/timeout block must prevent a pass.
- Preserve caller responses, error identity and masking. If collector/bridge/worker source changes
  become necessary, claim those files and rerun the affected correctness/lifecycle checks.

Deliverable: a runner whose positive and adverse controls demonstrate that it measures the named
costs and refuses incomplete results. This is harness validation, not product acceptance.

## 3. Run one bounded controlled matrix

Use fresh owned browser state, synthetic data, no network/theme traffic and the same source hashes.
Start with the existing four classes: successful GET, failed string POST, failed Request POST and
rejected string POST. Keep 24 balanced blocks/class with 100 calls/block, as in the reviewed control.
No post-hoc warmup removal, selective repetition or discarded outliers.

Add only three bounded stress cases, each with the same block accounting: a body over the existing
4 KiB observation cap, eight concurrent failed Request calls, and saturation above the existing
16-reader limit. Verify bounded omissions, unchanged caller data and zero readers/pending work after
flush. Choose fixed synthetic inputs before execution; avoid a full Cartesian product of sizes,
request classes and concurrency levels.

Measure report and persistence separately with fixed empty and full retained buffers. Report their
cost rather than hiding it in a request average. Never substitute a block-mean p95 for a request p95.

Deliverable: one complete matrix plus control results, all blocks, omissions, error counts and
source hashes. A failed or incomplete required cell stays in the result and blocks acceptance.

## 4. Run a balanced client pilot and make the decision

Use Pastael and Allbirds as the existing client/reference pair. No broader store search. Four
independent native/captured session pairs per store, two pairs in each order, 24 trusted variant
selections per session. Fresh session state, the same viewport/actions, one initial and one final
read-only cart check. No cart writes, add-to-cart, purchase or checkout in this pilot.

Use canonical field comparisons for cart items, attributes and note; retain raw-order equality as a
diagnostic. Up to three initial cart reads, each with a fixed 15-second timeout. If setup fails,
record the session as incomplete rather than replacing it with a successful session. Preserve
page-error/rejection counts in both modes; differences require investigation.

**Proposed engineering screen for this pilot:** paired session p95 input-to-update regression should
have an upper 95% confidence bound below 8 ms. Bootstrap at the session-pair level with a recorded
seed; four pairs can be too few to establish this. This is a proposed conservative screen, not a
new approved product threshold or proof of S-11.2. An uncertain bound is Inconclusive, not a pass.
Also exercise report/persistence under observation so deferred work cannot evade the page check.
Historical cart drift remains a risk until reproduced/classified; a new clean run cannot explain it.

Do not claim a precise 200-µs total-processing p95 from a 100-µs page clock or from CPU sampling.
Use separate browser profiling runs only to diagnose a failed budget. If the original target cannot
be evaluated with adequate precision and coverage, label that criterion Inconclusive.

| Decision | Evidence required | Resulting action |
|---|---|---|
| Proceed to the next research gate | Required cells/sessions complete; behavior/masking checks pass; resolved target mapping and applicable performance criteria supported by evidence | Continue research; this alone is not release approval |
| Redesign the collector path | Reproducible capture-caused behavior failure or a reliably exceeded agreed budget with attributable work | Change only the implicated path; verify with a new bounded plan |
| Inconclusive | Target ambiguity, insufficient timing precision/uncertainty, setup failures or unexplained behavior | Report the exact gap; no silent pass or unchanged repeat-to-pass |

## Work order and stop rule

1. Metric contract and runner validation.
2. Controlled matrix.
3. Client pilot and written decision.
4. Video/upload spike after this redesign work, following Umer's requested priority.

Plan for one working day, capped at six engineering hours for implementation/validation and one
fixed matrix/pilot attempt. This is a planning estimate, not a promise or a change to SPEC's original
spike budget. If the cap is reached, save partial evidence and identify the precise remaining gap;
propose revised scope/budget rather than extending the tests indefinitely.

Expected implementation area: `spikes/capture/durable/measurement-review.mjs`, new schema/validation
helpers and result files. Collector changes are outside the initial slice. No production extension,
manifest permissions/version, deployed Worker or frozen SPEC changes. Commit/push only when asked.

Repository docs remain authoritative; mirror the plan to the existing Notion capture page and link
it from BUILD/HANDOFF. Keep prior results as history. Execution is recorded separately; pilot screens remain research criteria, not new product sign-off.
