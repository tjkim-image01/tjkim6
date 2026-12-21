import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './shared/styles/shared.css'
import './styles/site.css'
import '../../../assets/brand.css'
import '../../../assets/site-menu.js'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
