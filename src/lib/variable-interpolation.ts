/**
 * Variable Interpolation Engine
 *
 * Resolves {{variable}} references in URLs, headers, bodies, and query params
 * using a scope chain: Global → Environment → Collection → Request
 *
 * Variable syntax: {{variableName}}
 */

export interface VariableScope {
  [key: string]: string | number | boolean | null | undefined
}

export interface VariableResolutionContext {
  global: VariableScope
  environment: VariableScope
  collection: VariableScope
  request: VariableScope
}

export interface ResolvedVariable {
  key: string
  value: string | number | boolean | null
  source: 'global' | 'environment' | 'collection' | 'request' | 'unresolved'
  resolved: boolean
}

const VARIABLE_REGEX = /\{\{([^{}]+)\}\}/g

/**
 * Resolve all {{variable}} references in a string using the provided scopes.
 * Returns the interpolated string and a list of resolution details.
 */
export function interpolate(
  input: string | undefined | null,
  context: VariableResolutionContext,
): { result: string; variables: ResolvedVariable[] } {
  if (input == null) {
    return { result: '', variables: [] }
  }

  const str = String(input)
  const variables: ResolvedVariable[] = []
  const resolvedKeys = new Set<string>()

  const result = str.replace(VARIABLE_REGEX, (match, key) => {
    const trimmedKey = key.trim()
    resolvedKeys.add(trimmedKey)

    // Resolve in scope order: request → collection → environment → global
    let value: string | number | boolean | null | undefined = undefined
    let source: ResolvedVariable['source'] = 'unresolved'

    if (trimmedKey in context.request && context.request[trimmedKey] !== undefined) {
      value = context.request[trimmedKey]
      source = 'request'
    } else if (trimmedKey in context.collection && context.collection[trimmedKey] !== undefined) {
      value = context.collection[trimmedKey]
      source = 'collection'
    } else if (trimmedKey in context.environment && context.environment[trimmedKey] !== undefined) {
      value = context.environment[trimmedKey]
      source = 'environment'
    } else if (trimmedKey in context.global && context.global[trimmedKey] !== undefined) {
      value = context.global[trimmedKey]
      source = 'global'
    }

    variables.push({
      key: trimmedKey,
      value: value ?? null,
      source,
      resolved: value !== undefined,
    })

    return value !== undefined ? String(value) : match
  })

  // Add unresolved variables to the list
  const allKeys = new Set<string>()
  str.replace(VARIABLE_REGEX, (_, key) => {
    allKeys.add(key.trim())
    return ''
  })

  for (const key of allKeys) {
    if (!resolvedKeys.has(key)) {
      variables.push({
        key,
        value: null,
        source: 'unresolved',
        resolved: false,
      })
    }
  }

  return { result, variables }
}

/**
 * Resolve a single variable value from the scope chain.
 */
export function resolveVariable(
  key: string,
  context: VariableResolutionContext,
): { value: string | number | boolean | null; source: string; resolved: boolean } {
  const trimmedKey = key.trim()

  if (trimmedKey in context.request && context.request[trimmedKey] !== undefined) {
    return { value: context.request[trimmedKey]!, source: 'request', resolved: true }
  }
  if (trimmedKey in context.collection && context.collection[trimmedKey] !== undefined) {
    return { value: context.collection[trimmedKey]!, source: 'collection', resolved: true }
  }
  if (trimmedKey in context.environment && context.environment[trimmedKey] !== undefined) {
    return { value: context.environment[trimmedKey]!, source: 'environment', resolved: true }
  }
  if (trimmedKey in context.global && context.global[trimmedKey] !== undefined) {
    return { value: context.global[trimmedKey]!, source: 'global', resolved: true }
  }

  return { value: null, source: 'unresolved', resolved: false }
}

/**
 * Extract all variable references from a string.
 */
export function extractVariables(input: string | undefined | null): string[] {
  if (input == null) return []
  const keys = new Set<string>()
  String(input).replace(VARIABLE_REGEX, (_, key) => {
    keys.add(key.trim())
    return ''
  })
  return Array.from(keys)
}

/**
 * Check if a string contains any unresolved {{variable}} references.
 */
export function hasUnresolvedVariables(
  input: string | undefined | null,
  context: VariableResolutionContext,
): boolean {
  if (input == null) return false
  const { variables } = interpolate(input, context)
  return variables.some((v) => !v.resolved)
}

/**
 * Build a variable resolution context from environment, collection, and request variables.
 */
export function buildContext({
  global,
  environmentVariables,
  collectionVariables,
  requestVariables,
}: {
  global?: VariableScope
  environmentVariables?: Array<{ key: string; value: string }>
  collectionVariables?: Array<{ key: string; value: string }>
  requestVariables?: Array<{ key: string; value: string }>
}): VariableResolutionContext {
  const toScope = (arr?: Array<{ key: string; value: string }>): VariableScope => {
    const scope: VariableScope = {}
    arr?.forEach((v) => {
      scope[v.key] = v.value
    })
    return scope
  }

  return {
    global: global ?? {},
    environment: toScope(environmentVariables),
    collection: toScope(collectionVariables),
    request: toScope(requestVariables),
  }
}

export default interpolate