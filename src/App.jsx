import { useState, useEffect } from 'react'
import './App.css'

const BACKEND_URL = 'https://urlshortnerbackend-six.vercel.app'

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [username, setUsername] = useState(localStorage.getItem('username') || '')
  
  // Modal visibility
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [isLogin, setIsLogin] = useState(true)
  
  // Auth Form State
  const [authUsername, setAuthUsername] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  // URL Shortener State
  const [urlInput, setUrlInput] = useState('')
  const [shortenedResult, setShortenedResult] = useState(null)
  const [urlLoading, setUrlLoading] = useState(false)
  const [urlError, setUrlError] = useState('')

  // URL History State
  const [myUrls, setMyUrls] = useState([])
  const [copiedIndex, setCopiedIndex] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!token) return

    let isActive = true

    fetch(`${BACKEND_URL}/url/my-urls`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(async (response) => {
        if (response.ok) {
          const resData = await response.json()
          if (isActive) {
            setMyUrls(resData.data || [])
          }
        } else if (response.status === 401) {
          handleLogout()
        }
      })
      .catch((err) => {
        console.error('Failed to fetch URL history:', err)
      })

    return () => {
      isActive = false
    }
  }, [token])

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    const endpoint = isLogin ? '/auth/login' : '/auth/signup'
    try {
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: authUsername, password: authPassword })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong')
      }

      if (isLogin) {
        const accessToken = data.data.accessToken
        const user = data.data.username || authUsername
        localStorage.setItem('token', accessToken)
        localStorage.setItem('username', user)
        setToken(accessToken)
        setUsername(user)
        setAuthUsername('')
        setAuthPassword('')
        setShowAuthModal(false)
      } else {
        setIsLogin(true)
        setAuthPassword('')
        setAuthError('Account created successfully! Please log in.')
      }
    } catch (err) {
      setAuthError(err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    setToken('')
    setUsername('')
    setMyUrls([])
    setShortenedResult(null)
  }

  function fetchHistory() {
    fetch(`${BACKEND_URL}/url/my-urls`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then(async (response) => {
        if (response.ok) {
          const resData = await response.json()
          setMyUrls(resData.data || [])
        } else if (response.status === 401) {
          handleLogout()
        }
      })
      .catch((err) => {
        console.error('Failed to fetch URL history:', err)
      })
  }

  const handleShorten = async (e) => {
    e.preventDefault()
    if (!urlInput) return

    if (!token) {
      setAuthError('Sign in to shorten and save links to your workspace.')
      setIsLogin(true)
      setShowAuthModal(true)
      return
    }

    setUrlError('')
    setShortenedResult(null)
    setUrlLoading(true)

    let cleanUrl = urlInput.trim()
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `http://${cleanUrl}`
    }

    try {
      const response = await fetch(`${BACKEND_URL}/url/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ url: cleanUrl })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Failed to shorten URL')
      }

      setShortenedResult(data.data)
      setUrlInput('')
      fetchHistory()
    } catch (err) {
      setUrlError(err.message)
    } finally {
      setUrlLoading(false)
    }
  }

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  const filteredUrls = myUrls.filter(item => 
    item.originalUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.shortenCode.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* SaaS Navigation Header */}
      <header className="dashboard-card" style={{ padding: '14px 24px', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: '64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>⚡</span>
            <span style={{ fontSize: '16px', fontWeight: '600', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
              Trimly Console
            </span>
          </div>
          <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)' }}></div>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-tertiary)', padding: '3px 8px', borderRadius: '4px' }}>
            Production
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {token ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* User avatar abbreviation */}
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--border-focus)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: '600',
                  textTransform: 'uppercase'
                }}>
                  {username ? username[0] : 'U'}
                </div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  {username}
                </span>
              </div>
              <button className="btn-secondary" onClick={handleLogout} style={{ padding: '6px 12px', fontSize: '12px', borderRadius: 'var(--radius-md)' }}>
                Sign Out
              </button>
            </div>
          ) : (
            <button className="btn-primary" onClick={() => { setIsLogin(true); setAuthError(''); setShowAuthModal(true); }} style={{ padding: '6px 14px', fontSize: '12px', borderRadius: 'var(--radius-md)' }}>
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Metric Cards Row */}
        {token && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div className="dashboard-card" style={{ padding: '20px', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Short URLs
              </span>
              <span style={{ fontSize: '28px', fontWeight: '700', color: 'var(--text-primary)' }}>
                {myUrls.length}
              </span>
            </div>
            <div className="dashboard-card" style={{ padding: '20px', gap: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Console Status
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }}></span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>Operational</span>
              </div>
            </div>
          </div>
        )}

        {/* Shorten Input Card */}
        <section className="dashboard-card" style={{ gap: '20px' }}>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '4px' }}>Shorten Destination Link</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              Enter your destination URL to generate a secure, high-performance shortened redirect.
            </p>
          </div>

          <form onSubmit={handleShorten} style={{ display: 'flex', gap: '12px', width: '100%' }}>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                required
                className="input-field"
                placeholder="https://example.com/some/very/long/destination/url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                style={{ padding: '12px 16px' }}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={urlLoading} style={{ padding: '12px 24px', fontWeight: '600' }}>
              {urlLoading ? 'Trim...' : 'Trim Link'}
            </button>
          </form>

          {urlError && (
            <div style={{ color: 'var(--error)', fontSize: '13px', paddingLeft: '2px' }}>
              {urlError}
            </div>
          )}

          {shortenedResult && (
            <div className="animate-fade-in" style={{
              padding: '16px',
              backgroundColor: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '20px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>DESTINATION</span>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{shortenedResult.originalUrl}</span>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>SHORTENED</span>
                  <a
                    href={`${BACKEND_URL}/url/${shortenedResult.shortenCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: 'var(--text-primary)',
                      fontWeight: '600',
                      fontSize: '14px',
                      textDecoration: 'underline'
                    }}
                  >
                    {`${BACKEND_URL}/url/${shortenedResult.shortenCode}`}
                  </a>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                <button
                  className="btn-secondary"
                  onClick={() => copyToClipboard(`${BACKEND_URL}/url/${shortenedResult.shortenCode}`, 'new')}
                  style={{ padding: '6px 14px', fontSize: '12px' }}
                >
                  {copiedIndex === 'new' ? 'Copied! ✓' : 'Copy Link'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Link Workspace List */}
        <section className="dashboard-card" style={{ gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: '600' }}>Link Catalog</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Manage and verify active shortened configurations.</p>
            </div>

            {token && myUrls.length > 0 && (
              <input
                type="text"
                className="input-field"
                placeholder="Filter links..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '220px', padding: '6px 12px', fontSize: '13px' }}
              />
            )}
          </div>

          {!token ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-lg)' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '14px', fontSize: '13px' }}>
                Create a secure account to display and configure active link redirects in your catalog workspace.
              </p>
              <button className="btn-secondary" onClick={() => { setIsLogin(true); setAuthError(''); setShowAuthModal(true); }} style={{ padding: '8px 16px', fontSize: '13px' }}>
                Connect Workspace
              </button>
            </div>
          ) : filteredUrls.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-lg)' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                {searchQuery ? 'No matching shortened configurations found.' : 'Catalog workspace is currently empty.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
              {filteredUrls.map((item, index) => {
                const fullShortUrl = `${BACKEND_URL}/url/${item.shortenCode}`
                return (
                  <div key={item._id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '12px 16px',
                    gap: '16px',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ flex: 1, minWidth: '220px', overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                        <a
                          href={fullShortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: 'var(--text-primary)',
                            fontSize: '14px',
                            fontWeight: '600',
                            textDecoration: 'none'
                          }}
                        >
                          /{item.shortenCode}
                        </a>
                        <span className="badge badge-success">active</span>
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        textOverflow: 'ellipsis',
                        overflow: 'hidden'
                      }}>
                        {item.originalUrl}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn-secondary"
                        onClick={() => copyToClipboard(fullShortUrl, index)}
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {copiedIndex === index ? 'Copied! ✓' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

      </main>

      {/* Auth Modal Overlay */}
      {showAuthModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }} onClick={() => setShowAuthModal(false)}>
          <div className="dashboard-card animate-fade-in" style={{
            width: '90%',
            maxWidth: '380px',
            position: 'relative',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            padding: '24px',
            gap: '16px'
          }} onClick={(e) => e.stopPropagation()}>
            
            <button
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '20px',
                cursor: 'pointer',
                lineHeight: '1'
              }}
              onClick={() => setShowAuthModal(false)}
            >
              &times;
            </button>

            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '4px' }}>
                {isLogin ? 'Sign In to Trimly' : 'Create Trimly Account'}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {isLogin ? 'Access your links workspace dashboard console.' : 'Get started by creating a local sandbox user.'}
              </p>
            </div>

            <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="input-group">
                <label className="input-label">Username</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="Enter username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label className="input-label">Password</label>
                <input
                  type="password"
                  required
                  className="input-field"
                  placeholder="Enter password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                />
              </div>

              {authError && (
                <div style={{
                  color: authError.includes('successfully') ? 'var(--success)' : 'var(--error)',
                  fontSize: '12px',
                  paddingLeft: '2px'
                }}>
                  {authError}
                </div>
              )}

              <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '6px', fontWeight: '600' }} disabled={authLoading}>
                {authLoading ? 'Trim authentication...' : isLogin ? 'Sign In' : 'Register User'}
              </button>
            </form>

            <div style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#fff',
                  fontWeight: '600',
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
                onClick={() => {
                  setIsLogin(!isLogin)
                  setAuthError('')
                }}
              >
                {isLogin ? 'Register' : 'Sign In'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default App
