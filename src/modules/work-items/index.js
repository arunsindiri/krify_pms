// Public interface of the work-items module. Everything outside the module
// imports it only through this file.
export { default as ProjectListScreen } from '@/modules/work-items/components/ProjectListScreen'
export { default as AddViewPopover } from '@/modules/work-items/components/project-list/AddViewPopover'
export { default as TaskGrid } from '@/modules/work-items/components/TaskGrid'
export { useTaskGridView } from '@/modules/work-items/hooks/useTaskGridView'
export {
  applyMove,
  describeMoveRejection,
} from '@/modules/work-items/model/gridMoves'
export {
  CATALOGUE,
  FIELD_GROUPS,
  FIELD_TYPES,
  coerceValue,
  createField,
  getFieldType,
  validateFieldDefinition,
} from '@/modules/work-items/model/fieldTypes'
export {
  addField,
  dependentsOf,
  removeField,
  updateField,
} from '@/modules/work-items/model/fieldMutations'
export {
  detailsOf,
  updateItemDetails,
} from '@/modules/work-items/model/taskDetails'
export {
  describeChange,
  describeDetailsChange,
  logActivity,
} from '@/modules/work-items/model/taskThread'
export {
  addGroup,
  addItem,
  addItemAfter,
  addSubtask,
  duplicateItem,
  moveGroup,
  removeItem,
  updateItemValue,
} from '@/modules/work-items/model/workItem'
