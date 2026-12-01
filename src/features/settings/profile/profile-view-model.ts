export function formatUserSex(sex?: number) {
  switch (sex) {
    case 1:
      return '男'
    case 2:
      return '女'
    default:
      return '未知'
  }
}

export function formatUserStatus(status?: number) {
  switch (status) {
    case 1:
      return '启用'
    case 0:
      return '停用'
    default:
      return '未知'
  }
}

export function formatText(value?: string | null) {
  const normalized = value?.trim()
  return normalized ? normalized : '未设置'
}
