import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  defaultEmptyAgentActivityBoundary,
  sanitizeAgentDisplayText,
} from '../features/home/agentActivityTypes.ts';

describe('Agent Activity Panel sanitization & boundary', () => {
  it('returns empty activities by default from fallback boundary', async () => {
    const res = await defaultEmptyAgentActivityBoundary.loadActivities();
    assert.deepEqual(res.activities, []);
    assert.deepEqual(res.blockedActions, []);
  });

  it('redacts emails, private phone numbers, and raw JSON payloads while preserving official helplines', () => {
    assert.equal(
      sanitizeAgentDisplayText('Contact student@example.com or +971 50 123 4567'),
      'Contact [redacted-email] or [redacted-phone]',
    );
    assert.equal(
      sanitizeAgentDisplayText('{"secret":"payload"}'),
      '[Structured payload hidden]',
    );
    assert.equal(
      sanitizeAgentDisplayText('Helpline 800 4673 active at 2027-01-01 11:53:27 UTC'),
      'Helpline 800 4673 active at 2027-01-01 11:53:27 UTC',
    );
  });
});
