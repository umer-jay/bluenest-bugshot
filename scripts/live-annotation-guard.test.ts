import { expect, it } from 'vitest';
import { LiveAnnotationGuard } from './live-annotation-guard';

it('blocks a send after an interrupted verification until the same report passes', () => {
  const guard = new LiveAnnotationGuard();
  guard.begin('first'); // Includes throws/timeouts before the verification finishes.
  expect(() => guard.assertSend('first')).toThrow('Annotation verification failed');
  guard.complete('other');
  expect(() => guard.assertSend('first')).toThrow();
  guard.complete('first');
  expect(() => guard.assertSend('first')).not.toThrow();
});
it('allows an intentionally unannotated new report without clearing the failed older report', () => {
  const guard = new LiveAnnotationGuard();
  guard.begin('failed');
  expect(() => guard.assertSend('new-capture')).not.toThrow();
  expect(() => guard.assertSend('failed')).toThrow();
});
it('an unsuccessful second attempt remains blocked after an earlier success', () => {
  const guard = new LiveAnnotationGuard();
  guard.begin('report'); guard.complete('report'); guard.begin('report');
  expect(() => guard.assertSend('report')).toThrow();
});
