import {
  CELL_LINES,
  FILTER_MODELS,
  getTaskStatusLabel,
  getTaskStatusClass,
  getNodeStatusLabel,
  getNodeStatusClass,
  buildDefaultTaskName,
  isValidFastaFileName,
  isValidTaskUuid,
  formatMetric
} from '@/utils/predict'

describe('predict utils', () => {
  it('枚举常量包含约定的细胞系与模型', () => {
    expect(CELL_LINES).toEqual(['K562', 'IMR90', 'GM12878'])
    expect(FILTER_MODELS).toEqual(['SDP-ChroNet', 'SDP-BERT', 'SDP-MATT'])
  })

  it('状态文案映射', () => {
    expect(getTaskStatusLabel('0')).toBe('待执行')
    expect(getTaskStatusLabel('1')).toBe('进行中')
    expect(getTaskStatusLabel('2')).toBe('已完成')
    expect(getTaskStatusLabel('3')).toBe('已取消')
    expect(getTaskStatusClass('9')).toBe('status-pending')
  })

  it('默认任务名格式为 细胞系-yyyyMMdd预测任务', () => {
    expect(buildDefaultTaskName('K562', new Date(2026, 11, 31))).toBe('K562-20261231预测任务')
    expect(buildDefaultTaskName('IMR90', new Date(2026, 0, 5))).toBe('IMR90-20260105预测任务')
  })

  it('FASTA 文件名校验', () => {
    expect(isValidFastaFileName('sample.fasta')).toBe(true)
    expect(isValidFastaFileName('SAMPLE.FA')).toBe(true)
    expect(isValidFastaFileName('sample.txt')).toBe(false)
    expect(isValidFastaFileName('')).toBe(false)
  })

  it('16位任务UUID校验', () => {
    expect(isValidTaskUuid('abcd-ccdc-ju8a-bbde')).toBe(true)
    expect(isValidTaskUuid('abcdccdcju8abbde')).toBe(false)
    expect(isValidTaskUuid('abcd-ccdc-ju8a-bbd')).toBe(false)
  })

  it('指标百分比格式化', () => {
    expect(formatMetric(0.9123)).toBe('91.23%')
    expect(formatMetric(null)).toBe('--')
    expect(formatMetric('abc')).toBe('--')
  })

  it('服务器节点状态映射', () => {
    expect(getNodeStatusLabel('0')).toBe('活跃')
    expect(getNodeStatusLabel('1')).toBe('繁忙')
    expect(getNodeStatusLabel('2')).toBe('停止维护')
    expect(getNodeStatusClass('1')).toBe('status-busy')
    expect(getNodeStatusLabel('9')).toBe('未知状态')
  })
})
