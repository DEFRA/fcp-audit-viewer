import { expect } from 'vitest'

const expectedFooterLinks = [
  'https://www.gov.uk/government/organisations/department-for-environment-food-rural-affairs',
  'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  'https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/'
]

export function expectFooter (document) {
  const footerLinks = Array.from(
    document.querySelectorAll('.govuk-footer__link'),
    (link) => link.getAttribute('href')
  )

  expect(footerLinks).toHaveLength(expectedFooterLinks.length)
  expect(footerLinks).toEqual(expect.arrayContaining(expectedFooterLinks))
}
