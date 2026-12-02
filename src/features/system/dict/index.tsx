import { useMutation } from '@tanstack/react-query'
import { Header } from '@/app/layout/header'
import { ProfileDropdown } from '@/app/layout/profile-dropdown'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Search } from '@/components/search'
import { useDictAccess } from './access'
import { refreshDictCache } from './api'
import { DictDataPanel } from './components/dict-data-panel'
import { DictDialogs } from './components/dict-dialogs'
import { DictTypePanel } from './components/dict-type-panel'
import { useDictData } from './use-dict-data'
import { useDictTypes } from './use-dict-types'

export function DictManagementPage() {
  const access = useDictAccess()
  const types = useDictTypes(access.canReadDetail)
  const data = useDictData(types.selectedType, access)

  const refreshCacheMutation = useMutation({
    mutationFn: refreshDictCache,
    onSuccess: () => {
      toast.success('字典缓存已刷新。')
    },
    onError: () => {
      toast.error('刷新字典缓存失败，请重试。')
    },
  })

  return (
    <>
      <Header fixed>
        <div className='flex items-center space-x-4'>
          <Search />
          <ProfileDropdown />
        </div>
      </Header>

      <Main fixed>
        <PageHeader
          title='字典管理'
          actions={
            access.canRefresh ? (
              <Button
                type='button'
                variant='outline'
                onClick={() => refreshCacheMutation.mutate()}
                disabled={refreshCacheMutation.isPending}
              >
                <RefreshCw
                  className={
                    refreshCacheMutation.isPending ? 'animate-spin' : undefined
                  }
                />
                刷新缓存
              </Button>
            ) : undefined
          }
        />

        <div className='grid flex-1 gap-4 xl:grid-cols-[380px_minmax(0,1fr)] fit:auto-rows-[minmax(min-content,1fr)]'>
          <DictTypePanel
            types={types}
            access={access}
            onScopeChange={() => data.setDataPage(1)}
          />
          <DictDataPanel
            selectedType={types.selectedType}
            data={data}
            access={access}
          />
        </div>
      </Main>

      <DictDialogs types={types} data={data} />
    </>
  )
}
