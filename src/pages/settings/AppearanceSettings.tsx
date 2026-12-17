import { IonLabel, IonListHeader, IonSegment, IonSegmentButton } from '@ionic/react'
import { APPEARANCES, isAppearance, saveAppearance, useAppearance } from '../../appearance/appearance'
import { SETTINGS_COPY } from './copy'

export function AppearanceSettings() {
  const appearance = useAppearance()

  return (
    <>
      <IonListHeader>
        <IonLabel>{SETTINGS_COPY.appearance}</IonLabel>
      </IonListHeader>
      <IonSegment
        className="inset-segment"
        aria-label={SETTINGS_COPY.appearance}
        value={appearance}
        onIonChange={({ detail: { value } }) => {
          if (isAppearance(value)) {
            saveAppearance(value)
          }
        }}
      >
        {APPEARANCES.map((option) => (
          <IonSegmentButton key={option} value={option}>
            <IonLabel>{SETTINGS_COPY.appearanceOptions[option]}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
    </>
  )
}
