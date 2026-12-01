import { UsersActionDialog } from './users-action-dialog'
import { UsersDeleteDialog } from './users-delete-dialog'
import { useUsers } from './users-dialog-context'

export function UsersDialogs() {
  const { open, currentRow, handleOpenChange } = useUsers()

  return (
    <>
      <UsersActionDialog
        key='user-add'
        open={open === 'add'}
        onOpenChange={(nextOpen) => handleOpenChange('add', nextOpen)}
      />

      {currentRow && (
        <>
          <UsersActionDialog
            key={`user-edit-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={(nextOpen) => handleOpenChange('edit', nextOpen)}
            currentRow={currentRow}
          />

          <UsersDeleteDialog
            key={`user-delete-${currentRow.id}`}
            open={open === 'delete'}
            onOpenChange={(nextOpen) => handleOpenChange('delete', nextOpen)}
            currentRow={currentRow}
          />
        </>
      )}
    </>
  )
}
