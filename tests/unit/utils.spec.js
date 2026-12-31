import { isExternal } from '@/utils/validate'
import { parseTime } from '@/utils/ruoyi'

describe('utils baseline', () => {
  it('isExternal 识别外部链接', () => {
    expect(isExternal('https://example.com')).toBe(true)
    expect(isExternal('mailto:a@b.com')).toBe(true)
    expect(isExternal('/system/user')).toBe(false)
  })

  it('parseTime 按格式输出日期', () => {
    expect(parseTime(new Date(2026, 0, 2, 3, 4, 5), '{y}-{m}-{d}')).toBe('2026-01-02')
  })
})
