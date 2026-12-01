import { RolesActionDialog } from './roles-action-dialog'
import { RolesDeleteDialog } from './roles-delete-dialog'
import { useRoles } from './roles-dialog-context'

export function RolesDialogs() {
  const { open, currentRow, handleOpenChange } = useRoles()

  return (
    <>
      <RolesActionDialog
        key='role-add'
        open={open === 'add'}
        onOpenChange={(nextOpen) => handleOpenChange('add', nextOpen)}
      />

      {currentRow && (
        <>
          <RolesActionDialog
            key={`role-edit-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={(nextOpen) => handleOpenChange('edit', nextOpen)}
            currentRow={currentRow}
          />

          <RolesDeleteDialog
            key={`role-delete-${currentRow.id}`}
            open={open === 'delete'}
            onOpenChange={(nextOpen) => handleOpenChange('delete', nextOpen)}
            currentRow={currentRow}
          />
        </>
      )}
    </>
  )
}
