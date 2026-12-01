import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { expect, test } from 'bun:test'
import { type DictDataListQuery } from './model'
import { dictDataPageQuery } from './use-dict-data'

const firstPage: DictDataListQuery = { pageNum: 1, pageSize: 10, dictType: 'a' }
const firstPageData = { total: 12, records: [] }

test('dict data keeps the previous page while the next page loads', () => {
  const client = new QueryClient()
  const firstOptions = dictDataPageQuery(firstPage, true)
  client.setQueryData(firstOptions.queryKey, firstPageData)
  const observer = new QueryObserver(client, firstOptions)

  observer.setOptions(dictDataPageQuery({ ...firstPage, pageNum: 2 }, true))
  const result = observer.getCurrentResult()

  expect(result.isPlaceholderData).toBe(true)
  expect(result.data).toEqual(firstPageData)
})

test('switching dict type does not show the previous type as placeholder', () => {
  const client = new QueryClient()
  const firstOptions = dictDataPageQuery(firstPage, true)
  client.setQueryData(firstOptions.queryKey, firstPageData)
  const observer = new QueryObserver(client, firstOptions)

  observer.setOptions(dictDataPageQuery({ ...firstPage, dictType: 'b' }, true))
  const result = observer.getCurrentResult()

  expect(result.isPlaceholderData).toBe(false)
  expect(result.data).toBeUndefined()
})
