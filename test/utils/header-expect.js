import { expect } from 'vitest'

export function expectHeader (document) {
  expect(document.querySelector('.govuk-header')).not.toBeNull()
}
