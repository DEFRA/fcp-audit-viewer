import { expect } from 'vitest'
import { config } from '../../src/config/config.js'

export function expectPageTitle (document, title) {
  const _title = title ? `${title} | ` : ''
  expect(document.querySelector('title')?.textContent).toMatch(`${_title}${config.get('serviceName')}`)
}
