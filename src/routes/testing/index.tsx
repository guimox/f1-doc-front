import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/testing/')({
  component: RouteComponent,
})

// Token exchange function
const exchangeCodeForToken = async (code:string) => {

const response = await fetch(`/auth/token?code=${code}`, {
  method: 'GET',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // important for cookies
})

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  return response.json()
}

function RouteComponent() {
  const [authCode, setAuthCode] = useState("")

  // Extract code from URL parameters on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const code = urlParams.get('code')
    const status = urlParams.get('status')

    if (code && status === 'success') {
      setAuthCode(code)
    }
  }, [])

  // Use TanStack Query for token exchange
  const {
    data: tokenData,
    isLoading,
    error,
    isError,
    isSuccess
  } = useQuery({
    queryKey: ['exchangeToken', authCode],
    queryFn: () => exchangeCodeForToken(authCode),
    enabled: !!authCode, // Only run when we have a code
    retry: 1, // Retry once on failure
    staleTime: 0, // Always fetch fresh data
    refetchOnWindowFocus: false, // Don't refetch on window focus
  })

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h2>OAuth Token Exchange</h2>
      
      {!authCode && (
        <div style={{ color: 'orange' }}>
          <p>No authorization code found in URL parameters.</p>
          <p>Expected URL format: ?status=success&code=your-code-here</p>
        </div>
      )}

      {authCode && (
        <div style={{ marginBottom: '20px' }}>
          <p><strong>Auth Code:</strong> {authCode}</p>
        </div>
      )}
      
      {isLoading && (
        <div style={{ color: 'blue' }}>
          <p>🔄 Exchanging code for tokens...</p>
        </div>
      )}
      
      {isError && (
        <div style={{ color: 'red', marginBottom: '20px' }}>
          <strong>❌ Error:</strong> {error?.message || 'Unknown error occurred'}
        </div>
      )}
      
      {isSuccess && tokenData && (
        <div>
          <h3>✅ Token Response:</h3>
          <pre style={{ 
            background: '#f0f8f0', 
            padding: '15px', 
            borderRadius: '5px',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            border: '1px solid #d4edda'
          }}>
            {JSON.stringify(tokenData, null, 2)}
          </pre>
          
          {/* Debug: Show current cookies */}
          <div style={{ marginTop: '15px', padding: '10px', background: '#fff3cd', borderRadius: '5px' }}>
            <h4>🍪 Current Cookies:</h4>
            <p><code>{document.cookie || 'No cookies found'}</code></p>
            
            {/* Test if cookie is sent with requests */}
            <button 
              onClick={async () => {
                try {
                  const response = await fetch('http://localhost:8080/auth/verify', {
                    credentials: 'include'
                  });
                  console.log('Verify response:', await response.text());
                } catch (err) {
                  console.log('Verify error:', err);
                }
              }}
              style={{ marginTop: '10px', padding: '8px 16px' }}
            >
              Test Cookie (Check Console)
            </button>
          </div>
          
          {/* Show individual token values if they exist */}
          {tokenData.access_token && (
            <div style={{ marginTop: '15px' }}>
              <h4>Token Details:</h4>
              <p><strong>Access Token:</strong> {tokenData.access_token}</p>
              {tokenData.refresh_token ? (
                <p style={{ color: 'orange' }}>
                  <strong>⚠️ Refresh Token:</strong> Found in response (should be httpOnly cookie instead)
                </p>
              ) : (
                <p style={{ color: 'green' }}>
                  <strong>✅ Refresh Token:</strong> Properly stored in httpOnly cookie
                </p>
              )}
              {tokenData.expires_in && (
                <p><strong>Expires In:</strong> {tokenData.expires_in} seconds</p>
              )}
              {tokenData.token_type && (
                <p><strong>Token Type:</strong> {tokenData.token_type}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}