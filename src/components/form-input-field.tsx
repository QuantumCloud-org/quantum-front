import { type ComponentProps } from 'react'
import { type Control, type FieldValues, type Path } from 'react-hook-form'
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RequiredFormLabel } from '@/components/required-form-label'

type FormInputFieldProps<T extends FieldValues> = {
  control: Control<T>
  name: Path<T>
  label: string
  required?: boolean
  className?: string
} & Pick<ComponentProps<typeof Input>, 'placeholder' | 'disabled' | 'inputMode'>

/** Labelled text input bound to a react-hook-form field. */
export function FormInputField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  className,
  ...inputProps
}: FormInputFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          {required ? (
            <RequiredFormLabel>{label}</RequiredFormLabel>
          ) : (
            <FormLabel>{label}</FormLabel>
          )}
          <FormControl>
            <Input {...inputProps} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
