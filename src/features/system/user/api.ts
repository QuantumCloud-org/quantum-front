import type { ApiResult } from '@/types/api'
import { getRecord, toNullableString } from '@/lib/api-normalize'
import { apiClient, unwrap } from '@/lib/http'
import { toId, toIdList } from '@/lib/ids'
import type {
  PagedResult,
  User,
  UserEditDetail,
  UserRoleOption,
} from './data/schema'
import {
  buildResetPasswordPayload,
  buildUserCreatePayload,
  buildUserListQuery,
  buildUserStatusPayload,
  buildUserUpdatePayload,
  type ResetPasswordFormInput,
  type UserCreateFormInput,
  type UserManagementSearch,
  type UserStatusUpdateInput,
  type UserUpdateFormInput,
} from './model'

function normalizeUserStatus(value: unknown): 0 | 1 {
  return Number(value ?? 1) === 0 ? 0 : 1
}

function normalizeUserSex(value: unknown): 0 | 1 | 2 {
  const parsed = Number(value ?? 0)
  if (parsed === 1 || parsed === 2) {
    return parsed
  }
  return 0
}

function normalizeUser(input: unknown): User {
  const record = getRecord(input)

  return {
    id: toId(record.id),
    username: String(record.username ?? ''),
    nickname: String(record.nickname ?? ''),
    deptName: toNullableString(record.deptName),
    email: toNullableString(record.email),
    phone: toNullableString(record.phone),
    sex: normalizeUserSex(record.sex),
    status: normalizeUserStatus(record.status),
    loginIp: toNullableString(record.loginIp),
    loginDate: toNullableString(record.loginDate),
    remark: toNullableString(record.remark),
    createTime: toNullableString(record.createTime),
  }
}

function normalizeUserEditDetail(input: unknown): UserEditDetail {
  const record = getRecord(input)

  return {
    id: toId(record.id),
    version: toId(record.version),
    username: String(record.username ?? ''),
    nickname: String(record.nickname ?? ''),
    email: toNullableString(record.email),
    phone: toNullableString(record.phone),
    sex: normalizeUserSex(record.sex),
    deptId:
      record.deptId === null || record.deptId === undefined
        ? null
        : toId(record.deptId),
    deptName: toNullableString(record.deptName),
    status: normalizeUserStatus(record.status),
    remark: toNullableString(record.remark),
    loginIp: toNullableString(record.loginIp),
    loginDate: toNullableString(record.loginDate),
    createTime: toNullableString(record.createTime),
  }
}

function normalizeRoleOption(input: unknown): UserRoleOption {
  const record = getRecord(input)

  return {
    id: toId(record.id),
    roleName: String(record.roleName ?? ''),
    roleKey: String(record.roleKey ?? ''),
    status: Number(record.status ?? 1),
  }
}

export async function fetchUsers(
  search: Partial<UserManagementSearch>,
  signal?: AbortSignal
) {
  const page = await unwrap(
    apiClient.get<ApiResult<PagedResult<unknown>>>('/system/user/list', {
      params: buildUserListQuery(search),
      signal,
    })
  )
  return {
    pageNum: Number(page.pageNum ?? 1),
    pageSize: Number(page.pageSize ?? 10),
    total: Number(page.total ?? 0),
    pages: Number(page.pages ?? 0),
    records: (page.records ?? []).map(normalizeUser),
  } satisfies PagedResult<User>
}

export async function fetchUserRoleIds(userId: string) {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>(`/system/user/${userId}/roles`)
  )

  return toIdList(data)
}

export async function fetchUserDetail(userId: string) {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>(`/system/user/${userId}`)
  )

  return normalizeUserEditDetail(data)
}

export async function fetchAllRoles() {
  const data = await unwrap(
    apiClient.get<ApiResult<unknown[]>>('/system/role/all')
  )

  return data.map(normalizeRoleOption)
}

export async function createUser(input: UserCreateFormInput) {
  const data = await unwrap(
    apiClient.post<ApiResult<number | string>>(
      '/system/user',
      buildUserCreatePayload(input)
    )
  )

  return toId(data)
}

export async function updateUser(input: UserUpdateFormInput) {
  return unwrap(
    apiClient.put<ApiResult<null>>(
      '/system/user',
      buildUserUpdatePayload(input)
    )
  )
}

export async function deleteUsers(userIds: string[]) {
  return unwrap(
    apiClient.delete<ApiResult<null>>(`/system/user/${userIds.join(',')}`)
  )
}

export async function changeUserStatus(input: UserStatusUpdateInput) {
  return unwrap(
    apiClient.put<ApiResult<null>>(
      '/system/user/changeStatus',
      buildUserStatusPayload(input)
    )
  )
}

export async function resetUserPassword(input: ResetPasswordFormInput) {
  return unwrap(
    apiClient.put<ApiResult<null>>(
      '/system/user/resetPwd',
      buildResetPasswordPayload(input)
    )
  )
}
