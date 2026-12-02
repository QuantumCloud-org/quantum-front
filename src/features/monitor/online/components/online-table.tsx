import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, type OnlineUser } from '../model'

function formatTokenId(tokenId: string) {
  if (tokenId.length <= 20) {
    return tokenId
  }
  return `${tokenId.slice(0, 8)}...${tokenId.slice(-8)}`
}

type OnlineTableProps = {
  filteredUsers: OnlineUser[]
  isLoading: boolean
  hasFilters: boolean
  canForceLogout: boolean
  selectedTokenIds: Set<string>
  allSelected: boolean
  someSelected: boolean
  toggleSelectAll: (checked: boolean) => void
  toggleSelect: (tokenId: string) => void
  setLogoutTarget: (user: OnlineUser) => void
}

export function OnlineTable({
  filteredUsers,
  isLoading,
  hasFilters,
  canForceLogout,
  selectedTokenIds,
  allSelected,
  someSelected,
  toggleSelectAll,
  toggleSelect,
  setLogoutTarget,
}: OnlineTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {canForceLogout ? (
            <TableHead className='w-10'>
              <Checkbox
                checked={allSelected || (someSelected && 'indeterminate')}
                onCheckedChange={(value) => toggleSelectAll(Boolean(value))}
                aria-label='全选当前在线会话'
                className='translate-y-[2px]'
              />
            </TableHead>
          ) : null}
          <TableHead className='w-48'>用户</TableHead>
          <TableHead className='w-36'>部门</TableHead>
          <TableHead className='w-52'>登录地址</TableHead>
          <TableHead className='w-40'>登录时间</TableHead>
          <TableHead className='w-40'>登录设备</TableHead>
          <TableHead>会话 Token</TableHead>
          <TableHead className='w-20 text-right'>操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableRow>
            <TableCell
              colSpan={canForceLogout ? 8 : 7}
              className='text-center text-sm text-muted-foreground'
            >
              在线用户数据加载中...
            </TableCell>
          </TableRow>
        ) : filteredUsers.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={canForceLogout ? 8 : 7}
              className='text-center text-sm text-muted-foreground'
            >
              {hasFilters ? '当前筛选条件暂无在线会话' : '暂无在线会话'}
            </TableCell>
          </TableRow>
        ) : (
          filteredUsers.map((user) => (
            <TableRow key={user.tokenId}>
              {canForceLogout ? (
                <TableCell>
                  <Checkbox
                    checked={selectedTokenIds.has(user.tokenId)}
                    onCheckedChange={() => toggleSelect(user.tokenId)}
                    aria-label='选择当前在线会话'
                    className='translate-y-[2px]'
                  />
                </TableCell>
              ) : null}
              <TableCell>
                <div className='space-y-1'>
                  <div className='font-medium'>{user.username || '-'}</div>
                  <div className='text-xs text-muted-foreground'>
                    {user.nickname || '未设置昵称'}
                  </div>
                </div>
              </TableCell>
              <TableCell>{user.deptName || '-'}</TableCell>
              <TableCell>
                <div className='text-sm'>
                  {user.loginLocation || '未知地点'}
                  <span className='ml-2 font-mono text-xs text-muted-foreground'>
                    {user.loginIp || '-'}
                  </span>
                </div>
              </TableCell>
              <TableCell>{formatDateTime(user.loginTime)}</TableCell>
              <TableCell>
                <div className='space-y-1'>
                  <div>{user.browser || '-'}</div>
                  <div className='text-xs text-muted-foreground'>
                    {user.os || '未知系统'}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <code
                  className='block max-w-52 truncate text-xs'
                  title={user.tokenId}
                >
                  {formatTokenId(user.tokenId)}
                </code>
              </TableCell>
              <TableCell className='text-right'>
                {canForceLogout ? (
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    onClick={() => setLogoutTarget(user)}
                  >
                    <Trash2 className='size-4' />
                    强退
                  </Button>
                ) : (
                  <span className='text-xs text-muted-foreground'>无权限</span>
                )}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
