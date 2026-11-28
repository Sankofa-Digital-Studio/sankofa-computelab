import React from 'react'
import { N6_FILTERS, N6_MODULES, N6_MODULES_STORAGE_KEY } from './n6-modules-data.js'
import { TopicHub } from './TopicHub.jsx'

export function N6ModulesHub({ notify, onNav }) {
  return (
    <TopicHub
      storageKey={N6_MODULES_STORAGE_KEY}
      eyebrow="COMPUTER PRACTICE N6 · STANDALONE PACKS"
      title="N6 Modules 2–5 Mastery Hub"
      description="Complete N6 Modules 2–5 beyond drills: Financial/Lookup Decision Ladders, Information Systems Answer Engine, System Software Command Simulator (Mod 4), and Virus & Technical Wording Security Controls (Mod 5)."
      summaryFilePrefix="CPN6-Modules2-5"
      summaryLabel="N6 Modules 2–5"
      fileIdPrefix="n6mod"
      fileCourse="cpn6"
      modules={N6_MODULES}
      filters={N6_FILTERS}
      consolidationLabel="Integration & 200-Mark Mastery"
      notify={notify}
      onNav={onNav}
    />
  )
}
