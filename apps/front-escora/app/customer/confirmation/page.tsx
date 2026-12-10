'use client'

import { CustomerConfirmation } from '@/components/customer-confirmation'
import { getConfirmationCredentials } from '@/lib/confirmation-storage'
import { useEffect, useState } from 'react'

export default function ConfirmationPage() {
  const [credentials, setCredentials] = useState<{
    protocol: string
    token: string
  } | null>(null)

  // Hidrata credenciais do sessionStorage no mount. Os dados sobrevivem a
  // recarregamento da mesma aba, pois permanecem no sessionStorage.
  useEffect(() => {
    const saved = getConfirmationCredentials()
    if (saved) {
      setCredentials({ protocol: saved.protocol, token: saved.consultationToken })
    }
  }, [])

  return (
    <CustomerConfirmation
      protocol={credentials?.protocol ?? null}
      token={credentials?.token ?? null}
    />
  )
}
