import '@fontsource/cormorant/600.css'
import '@fontsource/cormorant/700.css'
import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/400-italic.css'
import '@fontsource/eb-garamond/600.css'
import '@fontsource/marck-script/400.css'

import './shared/ui/global.css'

import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import './shared/i18n'

const container = document.getElementById('root')
if (!container) {
  throw new Error('root element is missing in index.html')
}

createRoot(container).render(<App />)
