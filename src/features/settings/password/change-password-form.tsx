import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  passwordChangeSchema,
  type PasswordChangeValues,
} from '@/lib/password-schema'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { PasswordInput } from '@/components/password-input'
import { submitPasswordChange } from './change-password-flow'

const fields = [
  { name: 'oldPassword', label: '旧密码', autoComplete: 'current-password' },
  { name: 'newPassword', label: '新密码', autoComplete: 'new-password' },
  {
    name: 'confirmPassword',
    label: '确认新密码',
    autoComplete: 'new-password',
  },
] as const

export function ChangePasswordForm() {
  const navigate = useNavigate()
  const form = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
  })

  const handleSubmit = async (values: PasswordChangeValues) => {
    const error = await submitPasswordChange(values, () =>
      navigate({ to: '/sign-in', replace: true })
    )
    if (error) toast.error(error)
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => {
          void form.handleSubmit(handleSubmit)(event)
        }}
        className='grid gap-4'
      >
        {fields.map(({ name, label, autoComplete }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete={autoComplete} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <div className='flex justify-end pt-2'>
          <Button type='submit' disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting && (
              <Loader2 className='animate-spin' />
            )}
            修改密码
          </Button>
        </div>
      </form>
    </Form>
  )
}
