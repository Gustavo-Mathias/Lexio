import { useQuery } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/store/authStore'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const setTokens = useAuthStore((state) => state.setTokens)
  const user = useAuthStore((state) => state.user)
  const location = useLocation()

  const { isLoading } = useQuery({
    queryKey: ['auth-check'],
    queryFn: async () => {
      const session = await authService.checkSession()
      setTokens(session.accessToken, session.user)
      return session
    },
    enabled: !accessToken,
    retry: false,
  })

  if (isLoading) {
    return <div className="screen-loader">Carregando Orbian...</div>
  }

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Conta cadastrada só pelo Acervo (sem contratar o Orbian Legal) — não tem
  // acesso ao sistema de gestão de casos, só ao próprio Acervo. O Acervo mora
  // num domínio separado (orbianlegal.com.br), não num subcaminho daqui —
  // precisa ser URL absoluta.
  if (user?.plan === 'acervo') {
    window.location.href = 'https://orbianlegal.com.br/'
    return <div className="screen-loader">Redirecionando para o Acervo...</div>
  }

  return children
}
