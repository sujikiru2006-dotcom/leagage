import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { analyticsPromise } from './firebase.js'

analyticsPromise.catch((error) => {
  console.error('Firebase analytics initialization failed:', error)
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
