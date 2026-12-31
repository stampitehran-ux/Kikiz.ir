import React,{lazy,Suspense} from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './theme.css'
import '@fontsource-variable/estedad'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/700.css'
import '@fontsource/eb-garamond/400-italic.css'
import '@fontsource/lato/400.css'
import '@fontsource/lato/700.css'

if (import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW === 'true' || /^\/admin(?:\/|$)/.test(window.location.pathname)) {
  let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if(!robots){robots=document.createElement('meta');robots.name='robots';document.head.appendChild(robots)}
  robots.content = 'noindex, nofollow'
}
const TrafficConsent=import.meta.env.VITE_KIKIZ_TRAFFIC_ENABLED==='true'&&import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW!=='true'
  ?lazy(()=>import('./TrafficConsent')):null

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App />{TrafficConsent&&<Suspense fallback={null}><TrafficConsent/></Suspense>}</React.StrictMode>,
)
