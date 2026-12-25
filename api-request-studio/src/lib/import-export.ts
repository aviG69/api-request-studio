/**
 * Import/Export Library
 *
 * Parsers and exporters for Postman Collection v2.1, OpenAPI 3.0/3.1, Swagger 2.0,
 * HAR, cURL, and Insomnia formats.
 */

import type { Request, RequestHeader, RequestQueryParam, RequestAuth, RequestSettings, CollectionVariable } from '@/types/collection'

export interface ImportResult {
  requests: Partial<Request>[]
  collections: Array<{ name: string; description?: string; parentId?: string; requests: Partial<Request>[] }>
  environments: Array<{ name: string; variables: Array<{ key: string; value: string }> }>
  variables: CollectionVariable[]
  errors: string[]
}

export interface ExportFormat {
  name: string
  extension: string
  mimeType: string
}

/**
 * Import a Postman Collection v2.1 JSON.
 */
export function importPostmanCollection(json: any): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const info = json.info || {}
    const items = json.item || []

    // Parse variables from collection level
    const now = new Date().toISOString()
    if (json.variable) {
      json.variable.forEach((v: { key: string; value: string; description?: string }) => {
        variables.push({
          id: `var_${Math.random().toString(36).slice(2)}`,
          key: v.key,
          value: v.value,
          type: 'DEFAULT',
          description: v.description ?? null,
          collectionId: '',
          createdAt: now,
          updatedAt: now,
        })
      })
    }

    // Parse environments
    // Postman collections don't include environments directly, but we can note that

    function processItem(item: any, collectionName: string): void {
      if (item.item) {
        // This is a folder/collection
        const subCollection = {
          name: item.name,
          description: item.description || null,
          requests: [] as Partial<Request>[],
        }
        item.item.forEach((sub: any) => processItem(sub, subCollection.name))
        collections.push(subCollection)
      } else if (item.request) {
        // This is a request
        const req = item.request
        const parsedRequest = parsePostmanRequest(req)
        parsedRequest.name = item.name || 'Untitled Request'
        parsedRequest.description = item.description || null
        requests.push(parsedRequest)

        // Find the last collection and add request to it
        const lastCollection = collections[collections.length - 1]
        if (lastCollection && lastCollection.name === collectionName) {
          lastCollection.requests.push(parsedRequest)
        }
      }
    }

    items.forEach((item: any) => processItem(item, info.name || 'Collection'))

    return { requests, collections, environments, variables, errors }
  } catch (error) {
    errors.push(`Postman import failed: ${error instanceof Error ? error.message : String(error)}`)
    return { requests, collections, environments, variables, errors }
  }
}

/**
 * Parse a single Postman request object.
 */
function parsePostmanRequest(req: any): Partial<Request> {
  const method = req.method || 'GET'
  const url = req.url
  let urlString = ''
  let queryParams: RequestQueryParam[] = []

  if (typeof url === 'string') {
    urlString = url
  } else if (url && url.raw) {
    urlString = url.raw
    if (url.query) {
      queryParams = url.query
        .filter((q: any) => q.key)
        .map((q: any) => ({
          key: q.key,
          value: q.value || '',
          enabled: q.disabled !== true,
        }))
    }
  }

  const headers: RequestHeader[] = (req.header || []).map((h: { key: string; value: string; disabled?: boolean }) => ({
    key: h.key,
    value: h.value || '',
    enabled: h.disabled !== true,
  }))

  let body: any = undefined
  let bodyType: string = 'NONE'

  if (req.body) {
    if (req.body.raw) {
      bodyType = 'RAW'
      body = req.body.raw
    } else if (req.body.formdata) {
      bodyType = 'FORM_DATA'
      body = {}
      req.body.formdata.forEach((f: { key: string; value: string; type?: string }) => {
        body[f.key] = f.value || ''
      })
    } else if (req.body.urlencoded) {
      bodyType = 'URLENCODED'
      body = {}
      req.body.urlencoded.forEach((f: { key: string; value: string }) => {
        body[f.key] = f.value || ''
      })
    } else if (req.body.graphql) {
      bodyType = 'GRAPHQL'
      body = {
        query: req.body.graphql.query || '',
        variables: req.body.graphql.variables || {},
      }
    } else if (req.body.options) {
      // File/binary - not supported in import
      bodyType = 'BINARY'
    }
  }

  const auth: RequestAuth | null = parsePostmanAuth(req.auth)
  const settings: RequestSettings = {
    timeout: 30000,
    followRedirects: true,
    sslVerification: true,
  }

  return {
    method: method as any,
    url: urlString,
    headers,
    queryParams,
    body,
    bodyType: bodyType as any,
    auth,
    settings,
  }
}

/**
 * Parse Postman auth object.
 */
function parsePostmanAuth(auth: any): RequestAuth | null {
  if (!auth) return null

  switch (auth.type) {
    case 'bearer':
      return {
        type: 'bearer',
        bearer: { token: auth.bearer?.[0]?.value || '' },
      }
    case 'basic':
      const user = auth.basic?.[0]?.user || ''
      const pass = auth.basic?.[0]?.password || ''
      return { type: 'basic', basic: { username: user, password: pass } }
    case 'apikey':
      return {
        type: 'api_key',
        apiKey: {
          key: auth.apikey?.[0]?.key || '',
          value: auth.apikey?.[0]?.value || '',
          addTo: (auth.apikey?.[0]?.in === 'query' ? 'query' : 'header') as 'header' | 'query',
        },
      }
    case 'digest':
      return {
        type: 'digest',
        digest: {
          username: auth.digest?.[0]?.user || '',
          password: auth.digest?.[0]?.password || '',
        },
      }
    case 'oauth2':
      return {
        type: 'oauth2',
        oauth2: {
          accessToken: auth.oauth2?.[0]?.accessToken || '',
        },
      }
    default:
      return null
  }
}

/**
 * Import OpenAPI 3.0/3.1 spec.
 */
export function importOpenAPI(json: any): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const openapi = json.openapi || json.swagger || ''
    const isOpenAPI3 = openapi.startsWith('3.')
    const paths = json.paths || {}
    const servers = json.servers || []
    const baseUrl = servers.length > 0 ? servers[0].url : ''

    Object.entries(paths).forEach(([path, pathItem]: [string, any]) => {
      if (!pathItem || typeof pathItem !== 'object') return

      const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']
      methods.forEach((method) => {
        const op = pathItem[method]
        if (!op) return

        const url = baseUrl + path
        const headers: RequestHeader[] = [
          { key: 'Content-Type', value: 'application/json', enabled: true },
          { key: 'Accept', value: 'application/json', enabled: true },
        ]

        const queryParams: RequestQueryParam[] = []
        ;(op.parameters || []).forEach((param: any) => {
          if (param.in === 'query') {
            queryParams.push({
              key: param.name,
              value: '',
              enabled: true,
            })
          } else if (param.in === 'header') {
            headers.push({
              key: param.name,
              value: '',
              enabled: true,
            })
          }
        })

        let body: any = undefined
        let bodyType: string = 'NONE'

        if (op.requestBody) {
          const content = op.requestBody.content || {}
          if (content['application/json']) {
            bodyType = 'JSON'
            body = {}
          } else if (content['application/x-www-form-urlencoded']) {
            bodyType = 'URLENCODED'
            body = {}
          }
        }

        requests.push({
          name: op.summary || `${method.toUpperCase()} ${path}`,
          description: op.description || null,
          method: method.toUpperCase() as any,
          url,
          headers,
          queryParams,
          body,
          bodyType: bodyType as any,
          auth: null,
          settings: {
            timeout: 30000,
            followRedirects: true,
            sslVerification: true,
          },
        })
      })
    })

    const collectionName = json.info?.title || 'OpenAPI Import'
    collections.push({
      name: collectionName,
      description: json.info?.description || null,
      requests,
    })

    return { requests, collections, environments, variables, errors }
  } catch (error) {
    errors.push(`OpenAPI import failed: ${error instanceof Error ? error.message : String(error)}`)
    return { requests, collections, environments, variables, errors }
  }
}

/**
 * Import HAR (HTTP Archive) format.
 */
export function importHAR(json: any): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const entries = json.log?.entries || []

    entries.forEach((entry: any) => {
      const request = entry.request
      const headers: RequestHeader[] = (request.headers || []).map((h: { name: string; value: string }) => ({
        key: h.name,
        value: h.value,
        enabled: true,
      }))

      const queryParams: RequestQueryParam[] = (request.queryString || []).map((q: { name: string; value: string }) => ({
        key: q.name,
        value: q.value,
        enabled: true,
      }))

      let body: any = undefined
      let bodyType: string = 'NONE'

      if (request.postData) {
        const mimeType = request.postData.mimeType || ''
        if (mimeType.includes('application/json')) {
          bodyType = 'JSON'
          body = request.postData.text ? JSON.parse(request.postData.text) : {}
        } else if (mimeType.includes('application/x-www-form-urlencoded')) {
          bodyType = 'URLENCODED'
          body = {}
          request.postData.params?.forEach((p: { name: string; value: string }) => {
            body[p.name] = p.value
          })
        } else {
          bodyType = 'RAW'
          body = request.postData.text || ''
        }
      }

      requests.push({
        name: request.url || 'Untitled Request',
        description: null,
        method: request.method || 'GET',
        url: request.url || '',
        headers,
        queryParams,
        body,
        bodyType: bodyType as any,
        auth: null,
        settings: {
          timeout: 30000,
          followRedirects: true,
          sslVerification: true,
        },
      })
    })

    collections.push({
      name: 'HAR Import',
      requests,
    })

    return { requests, collections, environments, variables, errors }
  } catch (error) {
    errors.push(`HAR import failed: ${error instanceof Error ? error.message : String(error)}`)
    return { requests, collections, environments, variables, errors }
  }
}

/**
 * Import cURL command.
 */
export function importCurl(curlCommand: string): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const trimmed = curlCommand.trim()
    if (!trimmed.startsWith('curl')) {
      errors.push('Not a valid cURL command')
      return { requests, collections, environments, variables, errors }
    }

    // Extract URL
    const urlMatch = trimmed.match(/"([^"]+)"/)
    const url = urlMatch ? urlMatch[1] : ''

    // Extract method
    const methodMatch = trimmed.match(/-X\s+(\w+)/)
    const method = methodMatch ? methodMatch[1] : 'GET'

    // Extract headers
    const headers: RequestHeader[] = []
    const headerMatches = trimmed.matchAll(/-H\s+"([^"]+)"/g)
    for (const match of headerMatches) {
      const colonIdx = match[1].indexOf(':')
      if (colonIdx > 0) {
        headers.push({
          key: match[1].slice(0, colonIdx).trim(),
          value: match[1].slice(colonIdx + 1).trim(),
          enabled: true,
        })
      }
    }

    // Extract data
    let body: any = undefined
    let bodyType: string = 'NONE'

    const dataMatch = trimmed.match(/--data(?:-raw)?\s+"([^"]+)"/)
    if (dataMatch) {
      bodyType = 'JSON'
      try {
        body = JSON.parse(dataMatch[1])
      } catch {
        bodyType = 'RAW'
        body = dataMatch[1]
      }
    }

    const urlEncodedMatch = trimmed.match(/--data-urlencode\s+"([^"]+)"/)
    if (urlEncodedMatch) {
      bodyType = 'URLENCODED'
      body = {}
      urlEncodedMatch[1].split('&').forEach((pair) => {
        const [key, value] = pair.split('=')
        if (key) body[key] = value || ''
      })
    }

    requests.push({
      name: url || 'cURL Import',
      description: null,
      method: method as any,
      url,
      headers,
      queryParams: [],
      body,
      bodyType: bodyType as any,
      auth: null,
      settings: {
        timeout: 30000,
        followRedirects: true,
        sslVerification: true,
      },
    })

    collections.push({
      name: 'cURL Import',
      requests,
    })

    return { requests, collections, environments, variables, errors }
  } catch (error) {
    errors.push(`cURL import failed: ${error instanceof Error ? error.message : String(error)}`)
    return { requests, collections, environments, variables, errors }
  }
}

/**
 * Export to Postman Collection v2.1 format.
 */
export function exportPostmanCollection(
  requests: Request[],
  collectionName: string = 'API Request Studio Collection',
): string {
  const postmanItems = requests.map((req) => ({
    name: req.name,
    description: req.description || '',
    request: {
      method: req.method,
      header: req.headers
        .filter((h) => h.enabled)
        .map((h) => ({ key: h.key, value: h.value })),
      url: {
        raw: req.url,
        host: [req.url],
        query: req.queryParams
          .filter((p) => p.enabled)
          .map((p) => ({ key: p.key, value: p.value })),
      },
      body: req.body && req.bodyType !== 'NONE'
        ? {
            [req.bodyType === 'JSON' ? 'raw' : req.bodyType === 'FORM_DATA' ? 'formdata' : req.bodyType === 'URLENCODED' ? 'urlencoded' : 'raw']:
              req.bodyType === 'JSON' ? JSON.stringify(req.body, null, 2) :
              req.bodyType === 'FORM_DATA' || req.bodyType === 'URLENCODED' ? Object.entries(req.body).map(([k, v]) => ({ key: k, value: String(v) })) :
              String(req.body),
          }
        : undefined,
      auth: req.auth ? convertAuthToPostman(req.auth) : undefined,
    },
  }))

  const postman = {
    info: {
      name: collectionName,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: postmanItems,
  }

  return JSON.stringify(postman, null, 2)
}

/**
 * Convert internal auth format to Postman auth format.
 */
function convertAuthToPostman(auth: RequestAuth): any {
  switch (auth.type) {
    case 'bearer':
      return {
        type: 'bearer',
        bearer: [{ key: 'token', value: auth.bearer?.token || '' }],
      }
    case 'basic':
      return {
        type: 'basic',
        basic: [
          { key: 'user', value: auth.basic?.username || '' },
          { key: 'password', value: auth.basic?.password || '' },
        ],
      }
    case 'api_key':
      return {
        type: 'apikey',
        apikey: [
          {
            key: 'key',
            value: auth.apiKey?.key || '',
          },
          { key: 'value', value: auth.apiKey?.value || '' },
          { key: 'in', value: auth.apiKey?.addTo === 'query' ? 'query' : 'header' },
        ],
      }
    case 'digest':
      return {
        type: 'digest',
        digest: [
          { key: 'user', value: auth.digest?.username || '' },
          { key: 'password', value: auth.digest?.password || '' },
        ],
      }
    default:
      return null
  }
}

/**
 * Export to OpenAPI 3.0 format.
 */
export function exportOpenAPI(
  requests: Request[],
  collectionName: string = 'API Request Studio',
): string {
  const paths: Record<string, any> = {}

  requests.forEach((req) => {
    const path = req.url.replace(/\{[^}]+\}/g, '{$1}')
    const methodKey = req.method.toLowerCase()

    if (!paths[path]) {
      paths[path] = {}
    }

    paths[path][methodKey] = {
      summary: req.name,
      description: req.description || '',
      parameters: req.queryParams
        .filter((p) => p.enabled)
        .map((p) => ({
          name: p.key,
          in: 'query',
          required: false,
          schema: { type: 'string' },
        })),
      requestBody: req.body && req.bodyType !== 'NONE'
        ? {
            content: {
              [req.bodyType === 'JSON' ? 'application/json' : 'text/plain']: {
                schema: { type: 'object' },
              },
            },
          }
        : undefined,
      responses: {
        '200': {
          description: 'Successful response',
        },
      },
    }
  })

  const openapi = {
    openapi: '3.0.0',
    info: {
      title: collectionName,
      version: '1.0.0',
    },
    paths,
  }

  return JSON.stringify(openapi, null, 2)
}

/**
 * Export to HAR format.
 */
export function exportHAR(
  requests: Request[],
  pageTitle: string = 'API Request Studio Export',
): string {
  const har = {
    log: {
      version: '1.2',
      creator: {
        name: 'API Request Studio',
        version: '1.0.0',
      },
      pages: [
        {
          id: 'page_1',
          title: pageTitle,
          startedDateTime: new Date().toISOString(),
        },
      ],
      entries: requests.map((req, index) => ({
        pageref: 'page_1',
        startedDateTime: new Date().toISOString(),
        request: {
          method: req.method,
          url: req.url,
          httpVersion: 'HTTP/1.1',
          headers: req.headers
            .filter((h) => h.enabled)
            .map((h) => ({ name: h.key, value: h.value })),
          queryString: req.queryParams
            .filter((p) => p.enabled)
            .map((p) => ({ name: p.key, value: p.value })),
          postData: req.body && req.bodyType !== 'NONE'
            ? {
                mimeType: req.bodyType === 'JSON' ? 'application/json' : 'text/plain',
                text: typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
              }
            : undefined,
        },
        response: {
          status: 0,
          httpVersion: 'HTTP/1.1',
          headers: [],
          bodySize: 0,
          content: { size: 0, mimeType: 'application/octet-stream' },
        },
        cache: {},
        timings: { send: 0, receive: 0, wait: 0 },
      })),
    },
  }

  return JSON.stringify(har, null, 2)
}

/**
 * Supported export formats.
 */
export const EXPORT_FORMATS: ExportFormat[] = [
  { name: 'Postman Collection v2.1', extension: 'json', mimeType: 'application/json' },
  { name: 'OpenAPI 3.0', extension: 'json', mimeType: 'application/json' },
  { name: 'HAR (HTTP Archive)', extension: 'har', mimeType: 'application/json' },
]

/**
 * Detect import format from content.
 */
export function detectImportFormat(content: string): 'postman' | 'openapi' | 'har' | 'curl' | 'unknown' {
  const trimmed = content.trim()

  // Try cURL first
  if (trimmed.startsWith('curl ')) return 'curl'

  // Try JSON
  try {
    const json = JSON.parse(trimmed)
    if (json.info && json.info.schema?.includes('postman')) return 'postman'
    if (json.openapi || json.swagger) return 'openapi'
    if (json.log && json.log.version) return 'har'
  } catch {
    // Not JSON
  }

  return 'unknown'
}

export default importPostmanCollection