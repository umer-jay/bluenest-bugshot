# Saved-editor image readiness in hosted CI — 2026-12-10

[Hosted run48436168040](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48436168040)
at1a0a61e fails the existing saved-editor native check at line524: image.decode() raises EncodingError
after Close/Reopen. The new restricted-page test **passes** on that Ubuntu runner, along with the
other13native tests and all224unit/Worker checks. This is not evidence of a notification/platform
regression. [Exact failure and focused validation](validation.json).

## Narrow correction

AttachmentImage first shows its original blob URL, then asynchronously swaps it for a sampled
thumbnail and sets data-preview-ready=true. The test previously waited only for Title, then called
decode on every image while that source replacement could still occur. A source change can reject
a pending decode; the observed CI failure is consistent with that readiness race. No corrupted
uploaded bytes or product-state loss was observed/proven by this CI failure.

The saved attachment screenshot and reopened-editor decode now wait for the expected evidence.png
preview's actual ready attribute. The existing decode assertion remains unchanged. A broken current
image can still fail; there is no fixed sleep, ignored EncodingError, blanket retry, byte substitution,
visual tolerance or weakened provider/draft assertion. The static editor already uses this cue.

The focused native saved-editor test passes3consecutive fresh-browser runs in28.8seconds after the
correction; type-check passes. Existing unit/broader native checks are not redundantly repeated for
this test-only synchronization change. The subsequent [hosted run48439630384](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48439630384)
at e14fe6c succeeds, verifying the correction on that head.

No product UI/code, provider send, staging profile, Worker deployment, permissions, paid/production/
main/version or collector change. Tests use disposable browser profiles and synthetic provider
fixtures, not a live Notion recovery proof. Existing [actual screenshots](../upload-recovery-2026-12-10/README.md)
remain current; no new UI screenshot applies to a synchronization correction.

Healthy latency measurement was deferred to resolve the hosted failure first. Next read the new
head's CI result, then measure a no-fault/no-restart screenshot flow. Signed-off S-11.1 targets are
popup<1second and screenshot card<15seconds; the older30-second preference does not replace them.
Keep automated input time distinct from human think time, and keep all failed/broader gates open.
