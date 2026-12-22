import { browserStorage } from './browser-storage.js'
import { N6_MODULES, N6_MODULES_STORAGE_KEY } from './n6-modules-data.js'
import {
  computeTopicSummary,
  evaluateQuickCheck,
  formatTopicSummaryText,
  initialModuleProgress,
  isTopicModuleComplete,
  readTopicStore,
  writeTopicStore,
} from './topic-engine.js'

export function readN6ModulesStore(storage = browserStorage()) {
  return readTopicStore(N6_MODULES_STORAGE_KEY, storage)
}

export function writeN6ModulesStore(store, storage = browserStorage()) {
  return writeTopicStore(N6_MODULES_STORAGE_KEY, store, storage)
}

export function isN6ModuleComplete(mod, progress) {
  return isTopicModuleComplete(mod, progress)
}

export function computeN6ModulesSummary(ownerProgress, modules = N6_MODULES) {
  return computeTopicSummary(ownerProgress, modules)
}

export function formatN6ModulesSummaryText({ ownerLabel = 'local-learner', ownerProgress, modules = N6_MODULES } = {}) {
  return formatTopicSummaryText({
    title: 'N6 Modules 2–5 Standalone Pack',
    ownerLabel,
    ownerProgress,
    modules,
    consolidationLabel: 'Integration & 200-Mark Mastery',
  })
}

export {
  N6_MODULES,
  N6_MODULES_STORAGE_KEY,
  evaluateQuickCheck,
  initialModuleProgress,
}
