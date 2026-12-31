import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, csvCell, suggestDays, normalizePhone, parseLocal, rentalTotal, sniffType, toLocal, tripDays } from '../lib/core.ts'

test('price is the daily rate times days', () => {
  assert.equal(rentalTotal(1500, 1), 1500)
  assert.equal(rentalTotal(2200, 3), 6600)
})
test('suggested days and calendar maths', () => {
  assert.equal(suggestDays(160), 1)
  assert.equal(suggestDays(360), 2)
  assert.equal(suggestDays(1800), 8)
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
})
test('days round up', () => {
  const a = parseLocal('2027-01-02T09:00')!
  assert.equal(tripDays(a, parseLocal('2027-01-02T12:00')!), 1)
  assert.equal(tripDays(a, parseLocal('2027-01-03T10:00')!), 2)
})
test('times are India time', () => {
  assert.equal(parseLocal('2027-01-02T09:00')!.toISOString(), '2027-01-02T03:30:00.000Z')
  assert.equal(toLocal(new Date('2027-01-02T03:30:00Z')), '2027-01-02T09:00')
  assert.equal(parseLocal('tomorrow'), null)
})
test('phone numbers', () => {
  assert.equal(normalizePhone('98765 43210'), '919876543210')
  assert.equal(normalizePhone('+91-98765-43210'), '919876543210')
  assert.equal(normalizePhone('+971501234567'), '971501234567')
  assert.equal(normalizePhone('12345'), null)
})
test('uploads are checked by content, and CSV cells cannot run formulas', () => {
  assert.equal(sniffType(new Uint8Array([0xff, 0xd8, 0xff, 0])), 'image/jpeg')
  assert.equal(sniffType(new TextEncoder().encode('<svg onload=alert(1)>')), null)
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`)
})
