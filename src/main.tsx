import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@fontsource-variable/estedad'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/700.css'
import '@fontsource/eb-garamond/400-italic.css'
import '@fontsource/lato/400.css'
import '@fontsource/lato/700.css'

if (import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW === 'true' && window.location.pathname === '/') {
  const robots = document.createElement('meta')
  robots.name = 'robots'; robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)
