import { useState } from 'react'
import { type NavigateFn } from '@/hooks/use-table-url-state'

type PagingSearch = { page?: number; pageSize?: number }

/**
 * Local page state for the dict data list, shaped as a search record so it can
 * drive useServerTable; switching dict types starts again from page one.
 */
export function useDictDataPaging(dictType: string | undefined) {
  const [paging, setPaging] = useState<PagingSearch & { dictType: string }>({
    dictType: '',
  })
  const search: PagingSearch = {
    page: dictType === paging.dictType ? paging.page : undefined,
    pageSize: paging.pageSize,
  }

  const navigate: NavigateFn = ({ search: update }) => {
    const next = (
      update === true
        ? search
        : typeof update === 'function'
          ? update(search)
          : update
    ) as PagingSearch
    setPaging({
      dictType: dictType ?? '',
      page: next.page,
      pageSize: next.pageSize,
    })
  }

  function setPage(page: number) {
    setPaging({
      dictType: dictType ?? '',
      page: page > 1 ? page : undefined,
      pageSize: search.pageSize,
    })
  }

  return {
    search,
    navigate,
    pageNum: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    setPage,
  }
}
