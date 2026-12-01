import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules begins with rules_version 2 and default-deny safety net', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('match /{document=**}'));
  assert.ok(rulesText.includes('allow read, write: if false;'));
});

test('firestore.rules denies /users list (PII isolation) and enforces email_verified', () => {
  assert.ok(rulesText.includes('allow list: if false;'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
});

test('firestore.rules enforces resource.data.uid == request.auth.uid on every subcollection list without get/exists', () => {
  const listLines = rulesText.split('\n').filter((line) => line.trim().startsWith('allow list:'));
  assert.ok(listLines.length >= 10);
  for (const line of listLines) {
    if (line.includes('if false;')) continue;
    assert.ok(line.includes('resource.data.uid == request.auth.uid'), `Missing uid check on: ${line}`);
    assert.equal(line.includes('get('), false, `Forbidden get() in list rule: ${line}`);
    assert.equal(line.includes('exists('), false, `Forbidden exists() in list rule: ${line}`);
  }
});

test('firestore.rules enforces isValid* validators, affectedKeys().hasOnly, and request.time timestamps', () => {
  assert.ok(rulesText.includes('isValidUserProfile('));
  assert.ok(rulesText.includes('isValidLearningRecord('));
  assert.ok(rulesText.includes('isValidRecordAttachment('));
  assert.ok(rulesText.includes('affectedKeys().hasOnly('));
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  assert.ok(rulesText.includes('incoming().createdAt == existing().createdAt'));
});
