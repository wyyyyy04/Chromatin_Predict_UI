// 预测任务模块公共常量与纯函数

export const CELL_LINES = ['K562', 'IMR90', 'GM12878']

export const FILTER_MODELS = ['SDP-ChroNet', 'SDP-BERT', 'SDP-MATT']

export const DEFAULT_MODEL_NAME = 'SDP-ChroNet'

export const TASK_STATUS = {
  '0': { label: '待执行', className: 'status-pending' },
  '1': { label: '进行中', className: 'status-running' },
  '2': { label: '已完成', className: 'status-finished' },
  '3': { label: '已取消', className: 'status-canceled' }
}

export const TASK_STATUS_OPTIONS = Object.keys(TASK_STATUS).map(value => ({
  value,
  label: TASK_STATUS[value].label
}))

export const NODE_STATUS = {
  '0': { label: '活跃', className: 'status-active' },
  '1': { label: '繁忙', className: 'status-busy' },
  '2': { label: '停止维护', className: 'status-maintenance' }
}

export const NODE_STATUS_OPTIONS = Object.keys(NODE_STATUS).map(value => ({
  value,
  label: NODE_STATUS[value].label
}))

export function getTaskStatusLabel(status) {
  return (TASK_STATUS[status] && TASK_STATUS[status].label) || '未知状态'
}

export function getTaskStatusClass(status) {
  return (TASK_STATUS[status] && TASK_STATUS[status].className) || 'status-pending'
}

export function getNodeStatusLabel(status) {
  return (NODE_STATUS[status] && NODE_STATUS[status].label) || '未知状态'
}

export function getNodeStatusClass(status) {
  return (NODE_STATUS[status] && NODE_STATUS[status].className) || 'status-active'
}

export function pad2(num) {
  return num < 10 ? '0' + num : String(num)
}

/**
 * 默认任务名：细胞系-yyyyMMdd预测任务
 */
export function buildDefaultTaskName(cellLine, date) {
  const d = date instanceof Date ? date : new Date()
  const day = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`
  return `${cellLine || ''}-${day}预测任务`
}

/**
 * 校验 FASTA 文件扩展名（.fasta / .fa）
 */
export function isValidFastaFileName(fileName) {
  if (!fileName || typeof fileName !== 'string') {
    return false
  }
  const lower = fileName.toLowerCase()
  return lower.endsWith('.fasta') || lower.endsWith('.fa')
}

/**
 * 校验后端生成的16位任务UUID（abcd-ccdc-ju8a-bbde）
 */
export function isValidTaskUuid(taskId) {
  return /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/.test(taskId || '')
}

/**
 * 百分比格式化（0.9123 -> 91.23%），无值返回 --
 */
export function formatMetric(value) {
  if (value === null || value === undefined || value === '') {
    return '--'
  }
  const num = Number(value)
  if (Number.isNaN(num)) {
    return '--'
  }
  return (num * 100).toFixed(2) + '%'
}
