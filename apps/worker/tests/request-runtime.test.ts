import { it, expect } from 'vitest';

it('the actual workerd runtime accepts fail-on-redirect credentialed provider requests', () => {
  // Provider spies do not construct Requests and previously hid this compatibility failure.
  // Keep the strict redirect policy without forwarding credentials to redirected hosts.
  const request = new Request('https://api.notion.com/v1/oauth/token', {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Basic synthetic-only' },
  });
  expect(request.redirect).toBe('error');
  expect(request.headers.get('Authorization')).toBe('Basic synthetic-only');
});
