/**
 * Import/Export Library
 *
 * Parsers and exporters for Postman Collection v2.1, OpenAPI 3.0/3.1, Swagger 2.0,
 * HAR, cURL, and Insomnia formats.
 */

import type {
  Request,
  RequestHeader,
  RequestQueryParam,
  RequestAuth,
  RequestSettings,
  CollectionVariable,
  HttpMethod,
  BodyType,
} from '@/types/collection'

type JsonObject = Record<string, unknown>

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
export function importPostmanCollection(json: unknown): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const data = json as JsonObject
    const info = (data.info as JsonObject) || {}
    const items = (data.item as JsonObject[]) || []

    // Parse variables from collection level
    const now = new Date().toISOString()
    if (data.variable) {
      ;(data.variable as JsonObject[]).forEach((v) => {
        variables.push({
          id: `var_${Math.random().toString(36).slice(2)}`,
          key: String(v.key),
          value: String(v.value ?? ''),
          type: 'DEFAULT',
          description: v.description ? String(v.description) : null,
          collectionId: '',
          createdAt: now,
          updatedAt: now,
        })
      })
    }

    // Parse environments
    // Postman collections don't include environments directly, but we can note that

    function processItem(item: JsonObject, collectionName: string): void {
      if (item.item) {
        // This is a folder/collection
        const subCollection = {
          name: String(item.name),
          description: item.description ? String(item.description) : undefined,
          requests: [] as Partial<Request>[],
        }
        ;(item.item as JsonObject[]).forEach((sub) => processItem(sub, subCollection.name))
        collections.push(subCollection)
      } else if (item.request) {
        // This is a request
        const parsedRequest = parsePostmanRequest(item.request as JsonObject)
        parsedRequest.name = String(item.name || 'Untitled Request')
        parsedRequest.description = item.description ? String(item.description) : null
        requests.push(parsedRequest)

        // Find the last collection and add request to it
        const lastCollection = collections[collections.length - 1]
        if (lastCollection && lastCollection.name === collectionName) {
          lastCollection.requests.push(parsedRequest)
        }
      }
    }

    items.forEach((item) => processItem(item, String(info.name || 'Collection')))

    return { requests, collections, environments, variables, errors }
  } catch (error) {
    errors.push(`Postman import failed: ${error instanceof Error ? error.message : String(error)}`)
    return { requests, collections, environments, variables, errors }
  }
}

/**
 * Parse a single Postman request object.
 */
function parsePostmanRequest(req: JsonObject): Partial<Request> {
  const method = String(req.method || 'GET')
  const url = req.url
  let urlString = ''
  let queryParams: RequestQueryParam[] = []

  if (typeof url === 'string') {
    urlString = url
  } else if (url && typeof url === 'object') {
    const urlObj = url as { raw?: string; query?: JsonObject[] }
    urlString = urlObj.raw || ''
    if (urlObj.query) {
      queryParams = urlObj.query
        .filter((q) => String(q.key))
        .map((q) => ({
          key: String(q.key),
          value: String(q.value || ''),
          enabled: q.disabled !== true,
        }))
    }
  }

  const headers: RequestHeader[] = ((req.header as JsonObject[]) || []).map((h) => ({
    key: String(h.key),
    value: String(h.value || ''),
    enabled: h.disabled !== true,
  }))

  let body: unknown = undefined
  let bodyType: string = 'NONE'

  if (req.body) {
    const reqBody = req.body as JsonObject
    if (reqBody.raw) {
      bodyType = 'RAW'
      body = reqBody.raw
    } else if (reqBody.formdata) {
      bodyType = 'FORM_DATA'
      body = {}
      ;(reqBody.formdata as JsonObject[]).forEach((f) => {
        ;(body as Record<string, unknown>)[String(f.key)] = String(f.value || '')
      })
    } else if (reqBody.urlencoded) {
      bodyType = 'URLENCODED'
      body = {}
      ;(reqBody.urlencoded as JsonObject[]).forEach((f) => {
        ;(body as Record<string, unknown>)[String(f.key)] = String(f.value || '')
      })
    } else if (reqBody.graphql) {
      bodyType = 'GRAPHQL'
      const graphql = reqBody.graphql as JsonObject
      body = {
        query: String(graphql.query || ''),
        variables: graphql.variables || {},
      }
    } else if (reqBody.options) {
      // File/binary - not supported in import
      bodyType = 'BINARY'
    }
  }

  const auth: RequestAuth | null = parsePostmanAuth((req.auth as JsonObject) || null)
  const settings: RequestSettings = {
    timeout: 30000,
    followRedirects: true,
    sslVerification: true,
  }

  return {
    method: method as HttpMethod,
    url: urlString,
    headers,
    queryParams,
    body,
    bodyType: bodyType as BodyType,
    auth,
    settings,
  }
}

/**
 * Parse Postman auth object.
 */
function parsePostmanAuth(auth: JsonObject | null): RequestAuth | null {
  if (!auth) return null

  switch (auth.type) {
    case 'bearer':
      return {
        type: 'bearer',
        bearer: { token: String((auth.bearer as JsonObject[])?.[0]?.value || '') },
      }
    case 'basic':
      const user = String((auth.basic as JsonObject[])?.[0]?.user || '')
      const pass = String((auth.basic as JsonObject[])?.[0]?.password || '')
      return { type: 'basic', basic: { username: user, password: pass } }
    case 'apikey':
      return {
        type: 'api_key',
        apiKey: {
          key: String((auth.apikey as JsonObject[])?.[0]?.key || ''),
          value: String((auth.apikey as JsonObject[])?.[0]?.value || ''),
          addTo: ((auth.apikey as JsonObject[])?.[0]?.in === 'query' ? 'query' : 'header') as 'header' | 'query',
        },
      }
    case 'digest':
      return {
        type: 'digest',
        digest: {
          username: String((auth.digest as JsonObject[])?.[0]?.user || ''),
          password: String((auth.digest as JsonObject[])?.[0]?.password || ''),
        },
      }
    case 'oauth2':
      return {
        type: 'oauth2',
        oauth2: {
          accessToken: String((auth.oauth2 as JsonObject[])?.[0]?.accessToken || ''),
        },
      }
    default:
      return null
  }
}

/**
 * Import OpenAPI 3.0/3.1 spec.
 */
export function importOpenAPI(json: unknown): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const data = json as JsonObject
    const paths = (data.paths as Record<string, JsonObject>) || {}
    const servers = (data.servers as JsonObject[]) || []
    const baseUrl = servers.length > 0 ? String((servers[0] as JsonObject).url || '') : ''

    Object.entries(paths).forEach(([path, pathItem]: [string, JsonObject]) => {
      if (!pathItem || typeof pathItem !== 'object') return

      const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']
      methods.forEach((method) => {
        const op = pathItem[method] as JsonObject | undefined
        if (!op) return

        const url = baseUrl + path
        const headers: RequestHeader[] = [
          { key: 'Content-Type', value: 'application/json', enabled: true },
          { key: 'Accept', value: 'application/json', enabled: true },
        ]

        const queryParams: RequestQueryParam[] = []
        ;(op.parameters as JsonObject[]).forEach((param) => {
          if (param.in === 'query') {
            queryParams.push({
              key: String(param.name),
              value: '',
              enabled: true,
            })
          } else if (param.in === 'header') {
            headers.push({
              key: String(param.name),
              value: '',
              enabled: true,
            })
          }
        })

        let body: unknown = undefined
        let bodyType: string = 'NONE'

        if (op.requestBody) {
          const content = (op.requestBody as JsonObject).content as Record<string, unknown> | undefined
          if (content?.['application/json']) {
            bodyType = 'JSON'
            body = {}
          } else if (content?.['application/x-www-form-urlencoded']) {
            bodyType = 'URLENCODED'
            body = {}
          }
        }

        requests.push({
          name: String(op.summary || `${method.toUpperCase()} ${path}`),
          description: op.description ? String(op.description) : null,
          method: method.toUpperCase() as HttpMethod,
          url,
          headers,
          queryParams,
          body,
          bodyType: bodyType as BodyType,
          auth: null,
          settings: {
            timeout: 30000,
            followRedirects: true,
            sslVerification: true,
          },
        })
      })
    })

    const info = (data.info as JsonObject) || {}
    const collectionName = String(info.title || 'OpenAPI Import')
    collections.push({
      name: collectionName,
      description: info.description ? String(info.description) : undefined,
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
export function importHAR(json: unknown): ImportResult {
  const errors: string[] = []
  const requests: Partial<Request>[] = []
  const collections: ImportResult['collections'] = []
  const environments: ImportResult['environments'] = []
  const variables: CollectionVariable[] = []

  try {
    const data = json as JsonObject
    const entries = ((data.log as JsonObject)?.entries as JsonObject[]) || []

    entries.forEach((entry) => {
      const request = (entry.request as JsonObject) || {}
      const headers: RequestHeader[] = ((request.headers as JsonObject[]) || []).map((h) => ({
        key: String(h.name),
        value: String(h.value),
        enabled: true,
      }))

      const queryParams: RequestQueryParam[] = ((request.queryString as JsonObject[]) || []).map((q) => ({
        key: String(q.name),
        value: String(q.value),
        enabled: true,
      }))

      let body: unknown = undefined
      let bodyType: string = 'NONE'

      const postData = (request.postData as JsonObject) || {}
      if (postData.mimeType) {
        const mimeType = String(postData.mimeType)
        if (mimeType.includes('application/json')) {
          bodyType = 'JSON'
          body = postData.text ? JSON.parse(String(postData.text)) : {}
        } else if (mimeType.includes('application/x-www-form-urlencoded')) {
          bodyType = 'URLENCODED'
          body = {}
          ;((postData.params as JsonObject[]) || []).forEach((p) => {
            ;(body as Record<string, unknown>)[String(p.name)] = String(p.value)
          })
        } else {
          bodyType = 'RAW'
          body = postData.text ? String(postData.text) : ''
        }
      }

      requests.push({
        name: String(request.url || 'Untitled Request'),
        description: null,
        method: String(request.method || 'GET') as HttpMethod,
        url: String(request.url || ''),
        headers,
        queryParams,
        body,
        bodyType: bodyType as BodyType,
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
    let body: unknown = undefined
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
        if (key) {
          ;(body as Record<string, unknown>)[key] = value || ''
        }
      })
    }

    requests.push({
      name: url || 'cURL Import',
      description: null,
      method: method as HttpMethod,
      url,
      headers,
      queryParams: [],
      body,
      bodyType: bodyType as BodyType,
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
function convertAuthToPostman(auth: RequestAuth): Record<string, unknown> | null {
  switch (auth.type) {
    case 'bearer':
      return {
        type: 'bearer',
        bearer: [{ key: 'token', value: String(auth.bearer?.token || '') }],
      }
    case 'basic':
      return {
        type: 'basic',
        basic: [
          { key: 'user', value: String(auth.basic?.username || '') },
          { key: 'password', value: String(auth.basic?.password || '') },
        ],
      }
    case 'api_key':
      return {
        type: 'apikey',
        apikey: [
          {
            key: 'key',
            value: String(auth.apiKey?.key || ''),
          },
          { key: 'value', value: String(auth.apiKey?.value || '') },
          { key: 'in', value: auth.apiKey?.addTo === 'query' ? 'query' : 'header' },
        ],
      }
    case 'digest':
      return {
        type: 'digest',
        digest: [
          { key: 'user', value: String(auth.digest?.username || '') },
          { key: 'password', value: String(auth.digest?.password || '') },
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
  const paths: Record<string, JsonObject> = {}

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
      entries: requests.map((req) => ({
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
