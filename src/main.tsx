import { setupIonicReact } from '@ionic/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/padding.css'
import '@ionic/react/css/flex-utils.css'
import '@ionic/react/css/display.css'
import '@ionic/react/css/palettes/dark.class.css'
import '../design-system/prayer-log/tokens.css'
import '../design-system/prayer-log/tokens-dark.css'
import './ionic-colors.css'
import './theme.css'
import './choice-buttons.css'
import './page-header.css'

import { App } from './App'
import { startAppearance } from './appearance/appearance'
import { blockSystemEdgeSwipe } from './navigation/edgeSwipe'
import { guardTapsDuringTransitions } from './navigation/tapGuard'
import { startUsageTracking } from './usage/usageTracking'

setupIonicReact({ mode: 'ios' })
startAppearance()

guardTapsDuringTransitions(document)
blockSystemEdgeSwipe(document)

navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void startUsageTracking(import.meta.env.VITE_POSTHOG_TOKEN)
