import { describe, beforeAll, beforeEach, afterAll, afterEach, test, expect, vi } from 'vitest'
import http2 from 'node:http2'
import { JSDOM } from 'jsdom'
import '../helpers/setup-server-mocks.js'
import { expectPageTitle } from '../../../utils/page-title-expect.js'
import { expectHeader } from '../../../utils/header-expect.js'
import { expectFooter } from '../../../utils/footer-expect.js'

const mockGet = vi.fn()
vi.mock('../../../../src/api/get.js', () => ({ get: mockGet }))

const mockSummary = {
  total: 42,
  applications: [
    {
      application: 'FCP001',
      total: 30,
      components: [
        { component: 'fcp-audit', total: 20 },
        { component: 'fcp-portal', total: 10 }
      ]
    },
    {
      application: 'FCP002',
      total: 12,
      components: [
        { component: 'fcp-service', total: 12 }
      ]
    }
  ]
}

const { constants: httpConstants } = http2
const { createServer } = await import('../../../../src/server.js')

describe('Audit route', () => {
  let server
  let response
  let document

  beforeAll(async () => {
    mockGet.mockResolvedValue({ data: { summary: mockSummary } })

    server = await createServer()
    await server.initialize()

    if (response) { return }

    response = await server.inject({
      method: 'GET',
      url: '/',
      auth: {
        strategy: 'session',
        credentials: {
          scope: ['Audit.View'],
          sessionId: 'test-session-id',
          oid: 'test-user-oid'
        }
      }
    })
    document = new JSDOM(response.payload).window.document
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('Should return status code 200 when hitting the audit page', async () => {
    expect(response.statusCode).toBe(httpConstants.HTTP_STATUS_OK)
  })

  test('Should render expected content', () => {
    expectPageTitle(document, '')
    expectHeader(document)
    expectFooter(document)
  })

  test('unauthenticated request redirects', async () => {
    const unauthResponse = await server.inject({
      method: 'GET',
      url: '/'
    })
    expect(unauthResponse.statusCode).toBe(httpConstants.HTTP_STATUS_FOUND)
  })

  test('renders total count', () => {
    const elements = document.querySelectorAll('[data-testid="app-page-body"]')
    expect(Array.from(elements, (element) => element.textContent).join('')).toContain('42')
  })

  test('renders application name', () => {
    expect(response.payload).toContain('FCP001')
  })

  test('view link points to /results', () => {
    const link = document.querySelectorAll('a[href="/results"]')
    expect(link.length).toBeGreaterThan(0)
    expect(link[0].textContent).toContain('View')
  })

  test('application view link points to /results with conditions', () => {
    const link = document.querySelectorAll('a[href*="/results?conditions"]')
    expect(link.length).toBeGreaterThan(0)
  })

  test('Query builder link present', () => {
    const link = document.querySelectorAll('a[href="/query"]')
    expect(Array.from(link, (element) => element.textContent).join('').trim()).toBe('Query builder')
  })

  test('calls get with the logged in user oid', async () => {
    mockGet.mockResolvedValueOnce({ data: { summary: mockSummary } })

    await server.inject({
      method: 'GET',
      url: '/',
      auth: {
        strategy: 'session',
        credentials: {
          scope: ['Audit.View'],
          sessionId: 'test-session-id',
          oid: 'test-user-oid'
        }
      }
    })

    expect(mockGet).toHaveBeenCalledWith('/summary', 'test-user-oid')
  })
})

describe('Audit route - error and null summary scenarios', () => {
  let server

  beforeEach(async () => {
    vi.clearAllMocks()
    server = await createServer()
    await server.initialize()
  })

  afterEach(async () => {
    await server.stop({ timeout: 0 })
  })

  test('renders summary unavailable when API throws', async () => {
    mockGet.mockRejectedValue(new Error('Backend unavailable'))

    const response = await server.inject({
      method: 'GET',
      url: '/',
      auth: {
        strategy: 'session',
        credentials: { scope: ['Audit.View'], sessionId: 'test-session-id' }
      }
    })

    expect(response.statusCode).toBe(httpConstants.HTTP_STATUS_OK)
    expect(response.payload).toContain('Summary data unavailable')
  })

  test('renders without crash when summary has no applications', async () => {
    mockGet.mockResolvedValue({ data: { summary: null } })

    const response = await server.inject({
      method: 'GET',
      url: '/',
      auth: {
        strategy: 'session',
        credentials: { scope: ['Audit.View'], sessionId: 'test-session-id' }
      }
    })

    expect(response.statusCode).toBe(httpConstants.HTTP_STATUS_OK)
    expect(response.payload).toContain('Summary data unavailable')
  })
})
