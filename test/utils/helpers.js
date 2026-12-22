function getOptions (page, method = 'GET', params = {}, listParams = {}) {
  const urlParams = new URLSearchParams(params)
  for (const key in listParams) {
    listParams[key].forEach(value => {
      urlParams.append(key, value)
    })
  }

  return {
    method,
    url: `/${page}?${urlParams.toString()}`,
    auth: {
      strategy: 'session',
      credentials: {
        scope: ['Audit.View'],
        sessionId: 'test-session-id',
        oid: 'test-user-oid'
      }
    }
  }
}

export {
  getOptions,

}
