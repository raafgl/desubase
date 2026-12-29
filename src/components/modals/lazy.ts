import { lazy } from 'react';

/** Each modal is its own file, which the first visit does not wait for. */
const modals = {
  detail: () => import('./DetailModal'),
  pending: () => import('./PendingModal'),
  reading: () => import('./ReadingModal'),
  edit: () => import('./EditModal'),
  delete: () => import('./DeleteModals'),
  export: () => import('./ExportModal'),
  import: () => import('./ImportModal'),
  index: () => import('./IndexModal'),
  backups: () => import('./BackupsModal'),
  maintenance: () => import('./MaintenanceModal'),
  statistics: () => import('./StatisticsModal'),
  sync: () => import('./SyncModal'),
};
export const DetailModal = lazy(() => modals.detail().then((m) => ({ default: m.DetailModal })));
export const PendingModal = lazy(() => modals.pending().then((m) => ({ default: m.PendingModal })));
export const ReadingModal = lazy(() => modals.reading().then((m) => ({ default: m.ReadingModal })));
export const EditModal = lazy(() => modals.edit().then((m) => ({ default: m.EditModal })));
export const DeleteModal = lazy(() => modals.delete().then((m) => ({ default: m.DeleteModal })));
export const DeleteAllModal = lazy(() => modals.delete().then((m) => ({ default: m.DeleteAllModal })));
export const ExportModal = lazy(() => modals.export().then((m) => ({ default: m.ExportModal })));
export const ImportModal = lazy(() => modals.import().then((m) => ({ default: m.ImportModal })));
export const IndexModal = lazy(() => modals.index().then((m) => ({ default: m.IndexModal })));
export const BackupsModal = lazy(() => modals.backups().then((m) => ({ default: m.BackupsModal })));
export const MaintenanceModal = lazy(() => modals.maintenance().then((m) => ({ default: m.MaintenanceModal })));
export const StatisticsModal = lazy(() => modals.statistics().then((m) => ({ default: m.StatisticsModal })));
export const SyncModal = lazy(() => modals.sync().then((m) => ({ default: m.SyncModal })));

/** Fetches them in advance, so that opening one never waits for its code. */
export const fetchModals = () => Object.values(modals).forEach((load) => void load());
