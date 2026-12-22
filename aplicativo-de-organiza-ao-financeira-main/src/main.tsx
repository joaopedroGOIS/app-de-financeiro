import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { EffectsPreviewPage } from './EffectsPreview'
import './styles/tokens.css'
import './styles/app.css'
import './styles/effects.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{new URLSearchParams(location.search).get('previa')==='efeitos'?<EffectsPreviewPage/>:<App/>}</React.StrictMode>
)
