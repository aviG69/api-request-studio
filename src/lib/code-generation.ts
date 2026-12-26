/**
 * Code Generation Library
 *
 * Generates code snippets for 10+ targets from a request definition.
 */

import type { Request, RequestHeader, RequestQueryParam, RequestAuth } from '@/types/collection'

export type CodeGenTarget =
  | 'curl'
  | 'fetch'
  | 'axios'
  | 'node'
  | 'python'
  | 'go'
  | 'java'
  | 'csharp'
  | 'rust'
  | 'swift'
  | 'powershell'

export interface CodeGenOptions {
  includeHeaders?: boolean
  includeTimeout?: boolean
  includeRedirects?: boolean
  includeAuth?: boolean
  indentSize?: number
}

const DEFAULT_OPTIONS: Required<CodeGenOptions> = {
  includeHeaders: true,
  includeTimeout: true,
  includeRedirects: true,
  includeAuth: true,
  indentSize: 2,
}

/**
 * Escape a string for use in a target language string literal.
 */
function escapeString(value: string, target: CodeGenTarget): string {
  switch (target) {
    case 'curl':
    case 'fetch':
    case 'axios':
    case 'node':
    case 'python':
    case 'java':
    case 'csharp':
    case 'swift':
    case 'powershell':
      return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r')
    case 'go':
      return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r')
    case 'rust':
      return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r')
  }
  return value
}

/**
 * Format headers as key-value pairs.
 */
function formatHeaders(
  headers: RequestHeader[],
  target: CodeGenTarget,
  options: Required<CodeGenOptions>,
): string {
  const enabledHeaders = headers.filter((h) => h.enabled && h.key)
  if (enabledHeaders.length === 0) return ''

  const indent = ' '.repeat(options.indentSize)

  switch (target) {
    case 'curl':
      return enabledHeaders
        .map((h) => `${indent}-H "${h.key}: ${escapeString(h.value, target)}"`)
        .join(' \\\n')
    case 'fetch':
      return `headers: {\n${enabledHeaders
        .map((h) => `${indent}${indent}"${h.key}": "${escapeString(h.value, target)}"`)
        .join(',\n')}\n${indent}}`
    case 'axios':
      return `headers: {\n${enabledHeaders
        .map((h) => `${indent}${indent}"${h.key}": "${escapeString(h.value, target)}"`)
        .join(',\n')}\n${indent}}`
    case 'node':
      return `headers: {\n${enabledHeaders
        .map((h) => `${indent}${indent}"${h.key}": "${escapeString(h.value, target)}"`)
        .join(',\n')}\n${indent}}`
    case 'python':
      return `headers = {\n${enabledHeaders
        .map((h) => `${indent}${indent}"${h.key}": "${escapeString(h.value, target)}"`)
        .join(',\n')}\n${indent}}`
    case 'go':
      return enabledHeaders
        .map((h) => `${indent}req.Header.Set("${h.key}", "${escapeString(h.value, target)}")`)
        .join('\n')
    case 'java':
      return enabledHeaders
        .map((h) => `${indent}request.header("${h.key}", "${escapeString(h.value, target)}");`)
        .join('\n')
    case 'csharp':
      return enabledHeaders
        .map((h) => `${indent}client.DefaultRequestHeaders.Add("${h.key}", "${escapeString(h.value, target)}");`)
        .join('\n')
    case 'rust':
      return enabledHeaders
        .map((h) => `${indent}.header("${h.key}", "${escapeString(h.value, target)}")`)
        .join('\n')
    case 'swift':
      return enabledHeaders
        .map((h) => `${indent}request.setValue("${escapeString(h.value, target)}", forHTTPHeaderField: "${h.key}")`)
        .join('\n')
    case 'powershell':
      return enabledHeaders
        .map((h) => `${indent}"${h.key}" = "${escapeString(h.value, target)}"`)
        .join(';\n')
  }
}

/**
 * Format query parameters as a URL search string.
 */
function formatQueryParams(
  params: RequestQueryParam[],
): string {
  const enabled = params.filter((p) => p.enabled && p.key)
  if (enabled.length === 0) return ''
  const searchParams = new URLSearchParams()
  enabled.forEach((p) => searchParams.append(p.key, p.value))
  return searchParams.toString()
}

/**
 * Format body for the target language.
 */
function formatBody(body: unknown, bodyType: string, target: CodeGenTarget): string | null {
  if (!body || bodyType === 'NONE') return null

  switch (target) {
    case 'curl':
      switch (bodyType) {
        case 'JSON':
          return `--data '${JSON.stringify(body)}'`
        case 'RAW':
          return `--data '${escapeString(typeof body === 'string' ? body : JSON.stringify(body), target)}'`
        case 'FORM_DATA':
          return Object.entries(body as Record<string, unknown>)
            .map(([k, v]) => `-F "${k}=${v}"`)
            .join(' \\\n')
        case 'URLENCODED':
          return `--data-urlencode '${new URLSearchParams(body as Record<string, string>).toString()}'`
        case 'GRAPHQL':
          return `--data '${JSON.stringify({ query: (body as { query: unknown; variables: unknown }).query, variables: (body as { query: unknown; variables: unknown }).variables })}'`
        default:
          return null
      }
    case 'fetch':
    case 'axios':
    case 'node':
      switch (bodyType) {
        case 'JSON':
          return `body: JSON.stringify(${JSON.stringify(body)})`
        case 'RAW':
          return `body: "${escapeString(typeof body === 'string' ? body : JSON.stringify(body), target)}"`
        case 'FORM_DATA':
          return `body: new URLSearchParams(${JSON.stringify(body)})`
        case 'URLENCODED':
          return `body: new URLSearchParams(${JSON.stringify(body)})`
        case 'GRAPHQL':
          return `body: JSON.stringify(${JSON.stringify({ query: (body as { query: unknown; variables: unknown }).query, variables: (body as { query: unknown; variables: unknown }).variables })})`
        default:
          return null
      }
    case 'python':
      switch (bodyType) {
        case 'JSON':
          return `json=${JSON.stringify(body)}`
        case 'RAW':
          return `data="${escapeString(typeof body === 'string' ? body : JSON.stringify(body), target)}"`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `data=${JSON.stringify(body)}`
        case 'GRAPHQL':
          return `json=${JSON.stringify({ query: (body as { query: unknown; variables: unknown }).query, variables: (body as { query: unknown; variables: unknown }).variables })}`
        default:
          return null
      }
    case 'go':
      switch (bodyType) {
        case 'JSON':
          return `body: strings.NewReader(\`${JSON.stringify(body)}\`)`
        case 'RAW':
          return `body: strings.NewReader("${escapeString(typeof body === 'string' ? body : JSON.stringify(body), target)}")`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `body: strings.NewReader(${JSON.stringify(new URLSearchParams(body as Record<string, string>).toString())})`
        case 'GRAPHQL':
          return `body: strings.NewReader(\`${JSON.stringify({ query: (body as { query: unknown; variables: unknown }).query, variables: (body as { query: unknown; variables: unknown }).variables })}\`)`
        default:
          return null
      }
    case 'java':
      switch (bodyType) {
        case 'JSON':
        case 'RAW':
        case 'GRAPHQL':
          return `.body(RequestBody.create(${JSON.stringify(body)}, MediaType.get("application/json")))`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `.body(RequestBody.create(${JSON.stringify(new URLSearchParams(body as Record<string, string>).toString())}, MediaType.get("application/x-www-form-urlencoded")))`
        default:
          return null
      }
    case 'csharp':
      switch (bodyType) {
        case 'JSON':
        case 'RAW':
        case 'GRAPHQL':
          return `content = new StringContent(${JSON.stringify(body)}, Encoding.UTF8, "application/json")`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `content = new FormUrlEncodedContent(${JSON.stringify(body)})`
        default:
          return null
      }
    case 'rust':
      switch (bodyType) {
        case 'JSON':
        case 'RAW':
        case 'GRAPHQL':
          return `.body(${JSON.stringify(body)})`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `.body(${JSON.stringify(new URLSearchParams(body as Record<string, string>).toString())})`
        default:
          return null
      }
    case 'swift':
      switch (bodyType) {
        case 'JSON':
        case 'RAW':
        case 'GRAPHQL':
          return `httpBody: ${JSON.stringify(body)}.data(using: .utf8)`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `httpBody: ${JSON.stringify(new URLSearchParams(body as Record<string, string>).toString())}.data(using: .utf8)`
        default:
          return null
      }
    case 'powershell':
      switch (bodyType) {
        case 'JSON':
        case 'RAW':
        case 'GRAPHQL':
          return `-Body ${JSON.stringify(body)}`
        case 'FORM_DATA':
        case 'URLENCODED':
          return `-Body (${JSON.stringify(body)})`
        default:
          return null
      }
  }
  return null
}

/**
 * Generate auth headers/params for the target language.
 */
function formatAuth(
  auth: RequestAuth | null,
  target: CodeGenTarget,
  options: Required<CodeGenOptions>,
): string {
  if (!auth || !options.includeAuth) return ''

  const indent = ' '.repeat(options.indentSize)

  switch (auth.type) {
    case 'bearer':
      if (!auth.bearer?.token) return ''
      switch (target) {
        case 'curl':
          return `${indent}-H "Authorization: Bearer ${escapeString(auth.bearer.token, target)}"`
        case 'fetch':
        case 'axios':
        case 'node':
          return `"Authorization": "Bearer ${escapeString(auth.bearer.token, target)}"`
        case 'python':
          return `"Authorization": "Bearer ${escapeString(auth.bearer.token, target)}"`
        case 'go':
          return `${indent}req.Header.Set("Authorization", "Bearer ${escapeString(auth.bearer.token, target)}")`
        case 'java':
          return `${indent}request.header("Authorization", "Bearer ${escapeString(auth.bearer.token, target)}");`
        case 'csharp':
          return `${indent}client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "${escapeString(auth.bearer.token, target)}");`
        case 'rust':
          return `${indent}.header("Authorization", "Bearer ${escapeString(auth.bearer.token, target)}")`
        case 'swift':
          return `${indent}request.setValue("Bearer ${escapeString(auth.bearer.token, target)}", forHTTPHeaderField: "Authorization")`
        case 'powershell':
          return `${indent}"Authorization" = "Bearer ${escapeString(auth.bearer.token, target)}"`
      }
    case 'basic':
      if (!auth.basic?.username || !auth.basic?.password) return ''
      const credentials = Buffer.from(`${auth.basic.username}:${auth.basic.password}`).toString('base64')
      switch (target) {
        case 'curl':
          return `${indent}-u "${auth.basic.username}:${escapeString(auth.basic.password, target)}"`
        case 'fetch':
        case 'axios':
        case 'node':
          return `"Authorization": "Basic ${credentials}"`
        case 'python':
          return `"Authorization": "Basic ${credentials}"`
        case 'go':
          return `${indent}req.SetBasicAuth("${auth.basic.username}", "${escapeString(auth.basic.password, target)}")`
        case 'java':
          return `${indent}request.header("Authorization", "Basic ${credentials}");`
        case 'csharp':
          return `${indent}var authValue = Convert.ToBase64String(Encoding.ASCII.GetBytes("${auth.basic.username}:${escapeString(auth.basic.password, target)}"));`
        case 'rust':
          return `${indent}.header("Authorization", "Basic ${credentials}")`
        case 'swift':
          return `${indent}let credentials = Data("${auth.basic.username}:${escapeString(auth.basic.password, target)}".utf8).base64EncodedString()`
        case 'powershell':
          return `${indent}$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${auth.basic.username}:${escapeString(auth.basic.password, target)}"))`
      }
    case 'api_key':
      if (!auth.apiKey) return ''
      const { key, value, addTo } = auth.apiKey
      switch (target) {
        case 'curl':
          return addTo === 'header'
            ? `${indent}-H "${key}: ${escapeString(value, target)}"`
            : ''
        case 'fetch':
        case 'axios':
        case 'node':
          return addTo === 'header' ? `"${key}": "${escapeString(value, target)}"` : ''
        case 'python':
          return addTo === 'header' ? `"${key}": "${escapeString(value, target)}"` : ''
        case 'go':
          return addTo === 'header'
            ? `${indent}req.Header.Set("${key}", "${escapeString(value, target)}")`
            : ''
        case 'java':
          return addTo === 'header' ? `${indent}request.header("${key}", "${escapeString(value, target)}");` : ''
        case 'csharp':
          return addTo === 'header'
            ? `${indent}client.DefaultRequestHeaders.Add("${key}", "${escapeString(value, target)}");`
            : ''
        case 'rust':
          return addTo === 'header' ? `${indent}.header("${key}", "${escapeString(value, target)}")` : ''
        case 'swift':
          return addTo === 'header'
            ? `${indent}request.setValue("${escapeString(value, target)}", forHTTPHeaderField: "${key}")`
            : ''
        case 'powershell':
          return addTo === 'header' ? `${indent}"${key}" = "${escapeString(value, target)}"` : ''
      }
    default:
      return ''
  }
}

/**
 * Generate code for a request in the specified target language.
 */
export function generateCode(
  request: Request,
  target: CodeGenTarget,
  options: CodeGenOptions = {},
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const indent = ' '.repeat(opts.indentSize)
  const queryString = formatQueryParams(request.queryParams)
  const url = queryString ? `${request.url}?${queryString}` : request.url
  const escapedUrl = escapeString(url, target)

  switch (target) {
    case 'curl': {
      const method = `-X ${request.method}`
      const headers = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const parts = [
        `curl ${method}`,
        headers ? headers : null,
        authPart ? authPart : null,
        body ? body : null,
        `"${escapedUrl}"`,
      ].filter(Boolean)

      return parts.join(' \\\n')
    }

    case 'fetch': {
      const headersObj = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const initParts: string[] = [`method: '${request.method}'`]
      if (headersObj) initParts.push(headersObj)
      if (authPart) initParts.push(authPart)
      if (body) initParts.push(body)
      if (opts.includeTimeout) initParams(initParts, opts)

      return `fetch("${escapedUrl}", {\n${initParts.join(`,\n${indent}`)}\n${indent}})`
    }

    case 'axios': {
      const headersObj = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const configParts: string[] = [`method: '${request.method}'`, `url: '${escapedUrl}'`]
      if (headersObj) configParts.push(headersObj)
      if (authPart) configParts.push(authPart)
      if (body) configParts.push(body)
      if (opts.includeTimeout) configParts.push(`${indent}timeout: ${request.settings?.timeout ?? 30000}`)

      return `axios({\n${configParts.join(`,\n${indent}`)}\n${indent}})`
    }

    case 'node': {
      const headersObj = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const optionsParts: string[] = [
        `method: '${request.method}'`,
        `headers: ${headersObj || '{ }'}`,
      ]
      if (authPart) optionsParts.push(authPart)
      if (body) optionsParts.push(`body: ${body}`)

      return `const options = {\n${optionsParts.join(`,\n${indent}`)}\n${indent}};\n\nfetch('${escapedUrl}', options)`
    }

    case 'python': {
      const headersObj = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const parts: string[] = [
        `import requests`,
        ``,
        `response = requests.${request.method.toLowerCase()}(`,
        `    '${escapedUrl}'`,
      ]
      if (headersObj) parts.push(`    headers=${headersObj},`)
      if (authPart) parts.push(`    ${authPart},`)
      if (body) parts.push(`    ${body},`)
      parts.push(`)`)

      return parts.join('\n')
    }

    case 'go': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      return `req, _ := http.NewRequest("${request.method}", '${escapedUrl}', ${body || 'nil'})\n${headersPart ? headersPart + '\n' : ''}${authPart ? authPart + '\n' : ''}resp, _ := http.DefaultClient.Do(req)`
    }

    case 'java': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      return `Request request = new Request.Builder()\n${indent}.url('${escapedUrl}')\n${indent}.method('${request.method}', ${body || 'null'})\n${headersPart ? indent + headersPart.replace(/\n/g, `\n${indent}`) + '\n' : ''}${authPart ? indent + authPart + '\n' : ''}.build();`
    }

    case 'csharp': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      return `var client = new HttpClient();\n${headersPart ? headersPart + '\n' : ''}${authPart ? authPart + '\n' : ''}var response = await client.${request.method.toLowerCase()}Async('${escapedUrl}', ${body || 'null'});`
    }

    case 'rust': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      return `let client = reqwest::Client::new();\nlet res = client.${request.method.toLowerCase()}('${escapedUrl}')\n${headersPart ? indent + headersPart.replace(/\n/g, `\n${indent}`) + '\n' : ''}${authPart ? indent + authPart + '\n' : ''}${body ? indent + body + '\n' : ''}.send()\n    .await?;`
    }

    case 'swift': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      return `var request = URLRequest(url: URL(string: '${escapedUrl}')!)\nrequest.httpMethod = '${request.method}'\n${headersPart ? headersPart.replace(/\n/g, `\n${indent}`) + '\n' : ''}${authPart ? authPart + '\n' : ''}${body ? body + '\n' : ''}let (data, response) = try await URLSession.shared.data(for: request)`
    }

    case 'powershell': {
      const headersPart = formatHeaders(request.headers, target, opts)
      const authPart = formatAuth(request.auth, target, opts)
      const body = formatBody(request.body, request.bodyType, target)

      const headersHash = headersPart ? `@{\n${headersPart}\n${indent}}` : '$null'
      return `$headers = ${headersHash}\n${authPart ? authPart + '\n' : ''}Invoke-RestMethod -Method '${request.method}' -Uri '${escapedUrl}' -Headers $headers ${body ? `-Body '${body}'` : ''}`
    }

    default:
      return `// Unsupported target: ${target}`
  }
}

/**
 * Generate code for multiple targets at once.
 */
export function generateAllTargets(
  request: Request,
  options: CodeGenOptions = {},
): Record<CodeGenTarget, string> {
  const targets: CodeGenTarget[] = [
    'curl',
    'fetch',
    'axios',
    'node',
    'python',
    'go',
    'java',
    'csharp',
    'rust',
    'swift',
    'powershell',
  ]

  const result: Record<CodeGenTarget, string> = {} as Record<CodeGenTarget, string>
  targets.forEach((t) => {
    result[t] = generateCode(request, t, options)
  })
  return result
}

// Helper for fetch init params
function initParams(parts: string[], opts: Required<CodeGenOptions>): void {
  if (opts.includeTimeout) parts.push(`timeout: 30000`)
  if (opts.includeRedirects) parts.push(`redirect: 'follow'`)
}

export default generateCode