import { messages, type Messages } from './i18n/index.ts'

type ErrorCode = keyof Messages['errors']

// Keep the error code in the query cache so changing languages also updates existing errors.
export class RegistryError extends Error {
  code: ErrorCode
  detail?: string

  constructor(code: ErrorCode, detail?: string) {
    super(detail || messages['zh-CN'].errors[code])
    this.code = code
    this.detail = detail
  }
}

export function errorText(error: Error, t: Messages) {
  if (error instanceof RegistryError) {
    const text = t.errors[error.code]
    return error.detail ? `${text} · ${error.detail}` : text
  }
  if (error.name === 'TimeoutError') return t.errors.timeout
  if (error instanceof TypeError) return t.errors.network
  if (error instanceof SyntaxError) return t.errors.response
  return error.message || t.errors.request
}
