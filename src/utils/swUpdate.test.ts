import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldTriggerAutoReload } from './swUpdateGuard';

test('shouldTriggerAutoReload skips reload on initial SW install without prior controller', () => {
  assert.equal(
    shouldTriggerAutoReload({
      nowMs: 100_000,
      lastReloadMs: null,
      hasPendingFormEdit: false,
      hadController: false,
    }),
    false
  );
});

test('shouldTriggerAutoReload defers reload while user is typing in price form', () => {
  assert.equal(
    shouldTriggerAutoReload({
      nowMs: 100_000,
      lastReloadMs: null,
      hasPendingFormEdit: true,
      hadController: true,
    }),
    false
  );
});

test('shouldTriggerAutoReload enforces cooldown to prevent reload loops', () => {
  assert.equal(
    shouldTriggerAutoReload({
      nowMs: 100_000,
      lastReloadMs: 92_000,
      hasPendingFormEdit: false,
      hadController: true,
      cooldownMs: 15_000,
    }),
    false
  );

  assert.equal(
    shouldTriggerAutoReload({
      nowMs: 120_000,
      lastReloadMs: 92_000,
      hasPendingFormEdit: false,
      hadController: true,
      cooldownMs: 15_000,
    }),
    true
  );
});
