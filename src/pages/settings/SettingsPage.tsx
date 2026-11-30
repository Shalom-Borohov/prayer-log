import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react'
import { downloadOutline, shareOutline } from 'ionicons/icons'
import { restoreFromBackup } from '../../backup/backupFile'
import { useLastBackup } from '../../backup/lastBackup'
import { useBackupFile } from '../../backup/useBackupFile'
import { useExportBackup } from '../../backup/useExportBackup'
import { Expander } from '../../components/Expander'
import { COMMON_COPY } from '../../copy/common'
import { RESTORE_COPY } from '../../copy/restore'
import type { Backup } from '../../data/backup'
import { dateTimeLabel } from '../../domain/format'
import { useSave } from '../../hooks/useSave'
import { useToast } from '../../hooks/useToast'
import { type Tab, tabPath } from '../../navigation/paths'
import { SETTINGS_COPY } from './copy'
import { FeedbackSettings } from './FeedbackSettings'
import { HistorySettings } from './HistorySettings'
import { ReminderSettings } from './ReminderSettings'
import { RESTORE_ALERT_CLASS } from './restoreAlert'
import { useUndoImport } from './useUndoImport'
import { VersionSettings } from './VersionSettings'
import './settings.css'

export function SettingsPage({ tab }: { tab: Tab }) {
  const [presentAlert] = useIonAlert()
  const { toast } = useToast()
  const save = useSave()
  const exportData = useExportBackup()
  const lastBackup = useLastBackup()
  const undoImport = useUndoImport()

  async function restore(backup: Backup) {
    if (await save(restoreFromBackup(backup))) {
      void toast(SETTINGS_COPY.backupRestored)
    }
  }

  const { pickFile, fileInputProps } = useBackupFile({
    onBackup(backup, comparison) {
      presentAlert({
        header: COMMON_COPY.importBackup,
        message: [RESTORE_COPY.importWarning, ...comparison].join('\n'),
        cssClass: RESTORE_ALERT_CLASS,
        buttons: [
          { text: COMMON_COPY.cancel, role: 'cancel' },
          { text: COMMON_COPY.confirmImport, role: 'destructive', handler: () => void restore(backup) },
        ],
      })
    },
    onFailure: (message) => void toast(message),
  })

  return (
    <IonPage>
      <IonHeader className="leather-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={tabPath(tab)} text={COMMON_COPY[tab]} />
          </IonButtons>
          <IonTitle>{COMMON_COPY.settings}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonListHeader>
          <IonLabel>{SETTINGS_COPY.backup}</IonLabel>
        </IonListHeader>
        <IonList inset>
          <IonItem button detail={false} onClick={exportData}>
            <IonIcon slot="start" color="primary" icon={shareOutline} aria-hidden="true" />
            <IonLabel>{COMMON_COPY.exportBackup}</IonLabel>
          </IonItem>
          <IonItem button detail={false} onClick={pickFile}>
            <IonIcon slot="start" color="primary" icon={downloadOutline} aria-hidden="true" />
            <IonLabel>{COMMON_COPY.importBackup}</IonLabel>
          </IonItem>
          {undoImport !== undefined && (
            <Expander open={undoImport !== null}>
              {undoImport && (
                <IonItem button detail={false} onClick={undoImport.confirm}>
                  <IonIcon slot="start" color="primary" icon={undoImport.icon} flipRtl aria-hidden="true" />
                  <IonLabel>{undoImport.label}</IonLabel>
                </IonItem>
              )}
            </Expander>
          )}
        </IonList>
        <IonNote className="list-footer">
          {lastBackup === null ? COMMON_COPY.noBackupYet : SETTINGS_COPY.lastBackup(dateTimeLabel(lastBackup))}
        </IonNote>
        {undoImport !== undefined && (
          <Expander open={undoImport !== null}>
            {undoImport && <IonNote className="list-footer">{undoImport.footnote}</IonNote>}
          </Expander>
        )}
        <IonNote className="list-footer">{SETTINGS_COPY.storageNote}</IonNote>
        <HistorySettings />
        <ReminderSettings />
        <FeedbackSettings />
        <VersionSettings />
        <input {...fileInputProps} />
      </IonContent>
    </IonPage>
  )
}
