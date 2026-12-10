const CONFIRMATION_CREDENTIALS_KEY = 'escora_confirmation_credentials'

export interface ConfirmationCredentials {
  protocol: string
  consultationToken: string
}

export function saveConfirmationCredentials(credentials: ConfirmationCredentials): void {
  try {
    sessionStorage.setItem(CONFIRMATION_CREDENTIALS_KEY, JSON.stringify(credentials))
  } catch {
    // sessionStorage may be unavailable in some environments
  }
}

export function getConfirmationCredentials(): ConfirmationCredentials | null {
  try {
    const raw = sessionStorage.getItem(CONFIRMATION_CREDENTIALS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ConfirmationCredentials
    if (parsed?.protocol && parsed?.consultationToken) return parsed
    return null
  } catch {
    // Ignore malformed session storage
    return null
  }
}
