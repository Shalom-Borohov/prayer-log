import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react'
import { calendarOutline, settingsOutline, statsChartOutline, sunnyOutline } from 'ionicons/icons'
import { Navigate, Route } from 'react-router-dom'
import { UpdateBar } from './appUpdate/UpdateBar'
import { useWhatsNew } from './appUpdate/useWhatsNew'
import { WhatsNewSheet } from './appUpdate/WhatsNewSheet'
import { COMMON_COPY } from './copy/common'
import { CALENDAR_PATH, SETTINGS_PATH, SETTINGS_SEGMENT, STATS_PATH, TODAY_PATH } from './navigation/paths'
import { CalendarPage } from './pages/calendar/CalendarPage'
import { LearningLogPage } from './pages/learningLog/LearningLogPage'
import { SettingsPage } from './pages/settings/SettingsPage'
import { StatsPage } from './pages/stats/StatsPage'
import { DateRoute, TodayDateRoute, TodayRoute } from './pages/today/DayRoutes'
import { useReminderSync } from './reminder/useReminderSync'

export function Tabs() {
  const whatsNew = useWhatsNew()
  useReminderSync()

  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="today" element={<TodayRoute />} />
        <Route path="today/:date" element={<TodayDateRoute />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="calendar/:date" element={<DateRoute tab="calendar" />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="stats/learning" element={<LearningLogPage />} />
        <Route path="stats/:date" element={<DateRoute tab="stats" />} />
        <Route path={SETTINGS_SEGMENT} element={<SettingsPage />} />
        <Route index element={<Navigate to="today" replace />} />
      </IonRouterOutlet>
      <UpdateBar />
      <IonTabBar slot="bottom">
        <IonTabButton tab="today" href={TODAY_PATH}>
          <IonIcon icon={sunnyOutline} aria-hidden="true" />
          <IonLabel>{COMMON_COPY.today}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="calendar" href={CALENDAR_PATH}>
          <IonIcon icon={calendarOutline} aria-hidden="true" />
          <IonLabel>{COMMON_COPY.calendar}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="stats" href={STATS_PATH}>
          <IonIcon icon={statsChartOutline} aria-hidden="true" />
          <IonLabel>{COMMON_COPY.stats}</IonLabel>
        </IonTabButton>
        <IonTabButton tab={SETTINGS_SEGMENT} href={SETTINGS_PATH}>
          <IonIcon icon={settingsOutline} aria-hidden="true" />
          <IonLabel>{COMMON_COPY.settings}</IonLabel>
        </IonTabButton>
      </IonTabBar>
      <WhatsNewSheet {...whatsNew} />
    </IonTabs>
  )
}
