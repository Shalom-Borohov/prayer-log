import { IonApp, IonRouterOutlet } from '@ionic/react'
import { IonReactHashRouter } from '@ionic/react-router'
import { Navigate, Route } from 'react-router-dom'
import { CALENDAR_PATH, SETTINGS_PATH, SETTINGS_SEGMENT, STATS_PATH, TODAY_PATH } from './navigation/paths'
import { RecoveryBoundary } from './recovery/RecoveryBoundary'
import { Tabs } from './Tabs'

const TABS_WITH_OLD_SETTINGS_LINKS = [TODAY_PATH, CALENDAR_PATH, STATS_PATH]

export function AppRoutes() {
  return (
    <IonRouterOutlet>
      {TABS_WITH_OLD_SETTINGS_LINKS.map((tabRoot) => (
        <Route
          key={tabRoot}
          path={`${tabRoot}/${SETTINGS_SEGMENT}`}
          element={<Navigate to={SETTINGS_PATH} replace />}
        />
      ))}
      <Route path="/tabs/*" element={<Tabs />} />
      <Route path="/" element={<Navigate to={TODAY_PATH} replace />} />
    </IonRouterOutlet>
  )
}

export function App() {
  return (
    <RecoveryBoundary>
      <IonApp>
        <IonReactHashRouter>
          <AppRoutes />
        </IonReactHashRouter>
      </IonApp>
    </RecoveryBoundary>
  )
}
