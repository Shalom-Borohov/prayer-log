import { IonButton, IonButtons, IonContent, IonHeader, IonModal, IonTitle, IonToolbar } from '@ionic/react'
import { useRef, useState } from 'react'
import { COMMON_COPY } from '../../../copy/common'
import type { LoadedParallels } from '../../../data/parallels/loadParallels'
import { learningPlaceLabel } from '../../../domain/learning'
import type { AmudGroup, GemaraEntry } from '../../../domain/parallels'
import { useToast } from '../../../hooks/useToast'
import { nameSheet } from '../../../sheets/sheetName'
import { NO_CAPTURE_CLASS } from '../../../usage/usageTracking'
import { PARALLELS_COPY } from './copy'
import { ParallelCard } from './ParallelCard'
import { useParallels } from './useParallels'
import './parallels.css'

const FULL_SHEET = { initialBreakpoint: 1, breakpoints: [0, 1], handle: false }

const TEXT_LICENCE_URL = 'https://creativecommons.org/licenses/by-nc/4.0/'

const LINKS_LICENCE_URL = 'https://creativecommons.org/licenses/by/4.0/'

function AmudParallels({ group }: { group: AmudGroup }) {
  return (
    <section>
      <h2 className="amud-heading">{group.label}</h2>
      {group.passages.map(({ key, opening, pairs }) => (
        <section key={key}>
          <h3 className="passage-heading">{opening}</h3>
          {pairs.map((pair, index) => (
            <ParallelCard key={index} pair={pair} />
          ))}
        </section>
      ))}
    </section>
  )
}

function Credits({ groups }: { groups: AmudGroup[] }) {
  const pairs = groups.flatMap(({ passages }) => passages.flatMap((passage) => passage.pairs))
  const hasFound = pairs.some(({ isFound }) => isFound)
  const hasMarked = pairs.some(({ isFound }) => !isFound)

  return (
    <footer className="parallels-credits">
      {hasFound && <p>{PARALLELS_COPY.foundNote}</p>}
      <p>
        {PARALLELS_COPY.textCredit} (
        <a href={TEXT_LICENCE_URL} target="_blank" rel="noreferrer">
          {PARALLELS_COPY.textLicence}
        </a>
        )
      </p>
      <p>
        {hasMarked ? PARALLELS_COPY.markedLinksCredit : PARALLELS_COPY.lawLinksCredit} (
        <a href={LINKS_LICENCE_URL} target="_blank" rel="noreferrer">
          {PARALLELS_COPY.linksLicence}
        </a>
        )
      </p>
    </footer>
  )
}

function missingMessage(opened: LoadedParallels | null) {
  if (!opened) {
    return PARALLELS_COPY.failed
  }

  return opened.isPartial ? PARALLELS_COPY.partial : null
}

function Parallels({ entry }: { entry: GemaraEntry }) {
  const { opened, progress, retry } = useParallels(entry)
  const { toast } = useToast()
  const content = useRef<HTMLDivElement>(null)
  const missing = missingMessage(opened)

  async function retryAndSay() {
    if (await retry()) {
      content.current?.focus({ preventScroll: true })
    } else {
      void toast(PARALLELS_COPY.stillMissing)
    }
  }

  return (
    <div ref={content} className="parallels" tabIndex={-1}>
      <div className="parallels-status">
        <p role="status">{progress === 'settled' ? missing : PARALLELS_COPY.loading}</p>
        {progress !== 'opening' && missing && (
          <button type="button" onClick={retryAndSay}>
            {PARALLELS_COPY.retry}
          </button>
        )}
      </div>
      {opened?.groups.map((group) => (
        <AmudParallels key={group.label} group={group} />
      ))}
      {opened && <Credits groups={opened.groups} />}
    </div>
  )
}

interface ParallelsSheetProps {
  entry: GemaraEntry
  onDismissed: () => void
}

export function ParallelsSheet({ entry, onDismissed }: ParallelsSheetProps) {
  const [isOpen, setIsOpen] = useState(true)
  const spokenName = PARALLELS_COPY.sheet(learningPlaceLabel(entry))

  return (
    <IonModal
      className={NO_CAPTURE_CLASS}
      isOpen={isOpen}
      onWillPresent={nameSheet(spokenName)}
      onDidDismiss={onDismissed}
      {...FULL_SHEET}
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>{PARALLELS_COPY.parallels}</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setIsOpen(false)}>{COMMON_COPY.close}</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <Parallels entry={entry} />
      </IonContent>
    </IonModal>
  )
}
