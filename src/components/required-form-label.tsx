import { FormLabel } from '@/components/ui/form'

/** Form label marked with a red asterisk for required fields. */
export function RequiredFormLabel({ children }: { children: string }) {
  return (
    <FormLabel className='flex items-center gap-1'>
      <span className='text-destructive'>*</span>
      <span>{children}</span>
    </FormLabel>
  )
}
