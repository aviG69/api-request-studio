import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const executeRequestSchema = z.object({
  requestId: z.string().cuid().optional(),
  workspaceId: z.string().cuid(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']),
  url: z.string().url(),
  headers: z.array(z.object({ key: z.string(), value: z.string(), enabled: z.boolean().default(true) })).default([]),
  queryParams: z.array(z.object({ key: z.string(), value: z.string(), enabled: z.boolean().default(true) })).default([]),
  body: z.any().optional(),
  bodyType: z.enum(['NONE', 'JSON', 'FORM_DATA', 'URLENCODED', 'RAW', 'BINARY', 'GRAPHQL']).default('NONE'),
  auth: z.any().optional(),
  settings: z.object({
    timeout: z.number().int().positive().max(300000).default(30000),
    followRedirects: z.boolean().default(true),
    sslVerification: z.boolean().default(true),
  }).default({ timeout: 30000, followRedirects: true, sslVerification: true }),
})

function buildUrl(url: string, queryParams: Array<{ key: string; value: string; enabled: boolean }>) {
  const urlObj = new URL(url)
  queryParams
    .filter((p) => p.enabled && p.key)
    .forEach((p) => urlObj.searchParams.append(p.key, p.value))
  return urlObj.toString()
}

/**
 * Reject URLs that resolve to private, loopback, or link-local addresses to
 * prevent server-side request forgery (SSRF) against the function host or
 * cloud metadata services.
 */
function isPrivateOrLocalUrl(urlString: string): boolean {
  let url: URL
  try {
    url = new URL(urlString)
  } catch {
    return true // treat unparseable URLs as unsafe
  }

  const protocol = url.protocol
  if (protocol !== 'http:' && protocol !== 'https:') {
    return true
  }

  const hostname = url.hostname.toLowerCase()

  // Block localhost and loopback hostnames
  if (hostname === 'localhost' || hostname === 'localhost.localdomain') {
    return true
  }

  // Block IPv4-mapped and literal IPv6 loopback / link-local
  if (hostname === '::1' || hostname === '::ffff:127.0.0.1') {
    return true
  }
  if (hostname.startsWith('fe80:')) {
    return true
  }

  // Parse IPv4 octets
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((o) => parseInt(o, 10))
    const [a, b] = octets

    // 0.0.0.0/8, 127.0.0.0/8 (loopback)
    if (octets[0] === 0 || octets[0] === 127) return true
    // 10.0.0.0/8
    if (a === 10) return true
    // 172.16.0.0/12
    if (a === 172 && b >= 16 && b <= 31) return true
    // 192.168.0.0/16
    if (a === 192 && b === 168) return true
    // 169.254.0.0/16 (link-local / metadata)
    if (a === 169 && b === 254) return true
  }

  return false
}

function buildHeaders(
  headers: Array<{ key: string; value: string; enabled: boolean }>,
  bodyType: string,
  body: unknown
) {
  const headerObj: Record<string, string> = {}

  headers
    .filter((h) => h.enabled && h.key)
    .forEach((h) => {
      headerObj[h.key] = h.value
    })

  if (body && bodyType !== 'NONE' && bodyType !== 'FORM_DATA' && !headerObj['Content-Type']) {
    const contentTypes: Record<string, string> = {
      JSON: 'application/json',
      URLENCODED: 'application/x-www-form-urlencoded',
      RAW: 'text/plain',
      GRAPHQL: 'application/json',
    }
    if (contentTypes[bodyType]) {
      headerObj['Content-Type'] = contentTypes[bodyType]
    }
  }

  return headerObj
}

function buildBody(body: unknown, bodyType: string) {
  if (!body || bodyType === 'NONE') return null

  switch (bodyType) {
    case 'JSON':
      return JSON.stringify(body)
    case 'URLENCODED':
      return new URLSearchParams(body as Record<string, string>).toString()
    case 'RAW':
      return typeof body === 'string' ? body : JSON.stringify(body)
    case 'GRAPHQL':
      return JSON.stringify({
        query: (body as { query: unknown }).query,
        variables: (body as { variables: unknown }).variables,
      })
    default:
      return null
  }
}

async function executeFetch(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string | null,
  settings: { timeout: number; followRedirects: boolean; sslVerification: boolean } = { timeout: 30000, followRedirects: true, sslVerification: true }
) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), settings.timeout)

  const startTime = performance.now()
  const timing = { dns: 0, tcp: 0, tls: 0, ttfb: 0, download: 0 }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body || undefined,
      redirect: settings.followRedirects ? 'follow' : 'manual',
      signal: controller.signal,
    })

    clearTimeout(timeoutId)
    const endTime = performance.now()
    timing.ttfb = endTime - startTime

    const responseStart = performance.now()
    const responseBody = await response.text()
    const responseEnd = performance.now()
    timing.download = responseEnd - responseStart

    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      body: responseBody,
      timing,
      responseTime: Math.round(endTime - startTime),
    }
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let data: z.infer<typeof executeRequestSchema> | undefined
  let finalUrl: string | undefined

  try {
    const body = await req.json()
    data = executeRequestSchema.parse(body)

    // Validate workspace membership before executing
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: session.user!.id!,
          workspaceId: data.workspaceId,
        },
      },
    })
    if (!membership) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    finalUrl = buildUrl(data.url, data.queryParams)

    // SSRF guard: refuse to fetch private/loopback/link-local addresses
    if (isPrivateOrLocalUrl(finalUrl)) {
      return NextResponse.json(
        { error: 'Requests to private or local network addresses are not allowed' },
        { status: 403 },
      )
    }

    const headers = buildHeaders(data.headers, data.bodyType, data.body)
    const requestBody = buildBody(data.body, data.bodyType)

    const result = await executeFetch(
      finalUrl,
      data.method,
      headers,
      requestBody,
      data.settings
    )

    let responseBody: string = result.body
    try {
      responseBody = JSON.stringify(JSON.parse(result.body))
    } catch {
      // Keep as text
    }

    // Save to history
    await prisma.requestHistory.create({
      data: {
        userId: session.user!.id!,
        requestId: data.requestId ?? undefined,
        workspaceId: data.workspaceId,
        method: data.method,
        url: finalUrl,
        headers: data.headers,
        queryParams: data.queryParams,
        body: data.body,
        bodyType: data.bodyType,
        auth: data.auth,
        statusCode: result.status,
        statusText: result.statusText,
        responseHeaders: result.headers,
        responseBody,
        responseTime: result.responseTime,
        timing: result.timing,
      },
    })

    return NextResponse.json({
      status: result.status,
      statusText: result.statusText,
      headers: result.headers,
      body: responseBody,
      timing: result.timing,
      responseTime: result.responseTime,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 })
    }

    const errorMessage = error instanceof Error ? error.message : 'Request failed'

    // Save error to history (only when we parsed a valid payload)
    if (session?.user && data && finalUrl) {
      try {
        await prisma.requestHistory.create({
          data: {
            userId: session.user!.id!,
            requestId: data.requestId ?? undefined,
            workspaceId: data.workspaceId,
            method: data.method,
            url: finalUrl,
            headers: data.headers,
            queryParams: data.queryParams,
            body: data.body,
            bodyType: data.bodyType,
            auth: data.auth,
            statusCode: null,
            statusText: null,
            responseHeaders: undefined,
            responseBody: undefined,
            responseTime: null,
            timing: undefined,
            error: errorMessage,
          },
        })
      } catch {
        // Ignore history save errors
      }
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}