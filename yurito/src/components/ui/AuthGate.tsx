import { ReactNode } from 'react'
import { signInWithPopup } from 'firebase/auth'
import { auth, googleProvider } from '@/lib/firebase'
import { useAuth } from '@/contexts/AuthContext'

interface AuthGateProps {
  children: ReactNode
}

export default function AuthGate({ children }: AuthGateProps) {
  const { user, loading } = useAuth()

  const allowedEmails = import.meta.env.VITE_ALLOWED_EMAILS?.split(',').map(
    (email: string) => email.trim()
  ) || []

  const isUserAllowed = user && allowedEmails.includes(user.email || '')

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100vw',
          height: '100vh',
          backgroundColor: '#F5F0E8',
        }}
      />
    )
  }

  if (!user) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100vw',
          height: '100vh',
          backgroundColor: '#F5F0E8',
          padding: '20px',
        }}
      >
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 'bold',
            marginBottom: '30px',
            color: '#333',
            textAlign: 'center',
          }}
        >
          ゆりとアプリ
        </h1>
        <button
          onClick={() => signInWithPopup(auth, googleProvider)}
          style={{
            padding: '16px 32px',
            fontSize: '18px',
            fontWeight: 'bold',
            backgroundColor: '#4285F4',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            minWidth: '200px',
          }}
        >
          Googleでログイン
        </button>
      </div>
    )
  }

  if (!isUserAllowed) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100vw',
          height: '100vh',
          backgroundColor: '#F5F0E8',
          padding: '20px',
        }}
      >
        <h1
          style={{
            fontSize: '24px',
            fontWeight: 'bold',
            marginBottom: '20px',
            color: '#333',
            textAlign: 'center',
          }}
        >
          アクセスできません
        </h1>
        <p
          style={{
            fontSize: '16px',
            color: '#666',
            marginBottom: '30px',
            textAlign: 'center',
          }}
        >
          このアカウント（{user.email}）ではご利用いただけません。
        </p>
        <button
          onClick={() => auth.signOut()}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            fontWeight: 'bold',
            backgroundColor: '#EA4335',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          ログアウト
        </button>
      </div>
    )
  }

  return <>{children}</>
}
