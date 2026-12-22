import { LoadingState } from '@/components/loading-state'
import { useAuth } from '@/context/auth-context'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

interface ProtectedRouteProps {
    role: 'voter' | 'admin'
    children: ReactNode
}

export function ProtectedRoute({ role, children }: ProtectedRouteProps) {
    const { user, loading } = useAuth()

    if (loading) {
        return <LoadingState variant="fullscreen" label="Memeriksa sesi login..." sublabel="Mohon tunggu sebentar" />
    }

    if (!user) {
        return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} replace />
    }

    if (user.role !== role) {
        return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />
    }

    return <>{children}</>
}
