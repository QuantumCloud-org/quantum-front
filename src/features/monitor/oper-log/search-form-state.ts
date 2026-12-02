import { type OperLogSearchFormState } from './components/oper-log-search-form'
import { type OperLogSearchState } from './search-schema'

/** Form fields mirroring the URL search; empty search gives a blank form. */
export function toOperLogSearchForm(
  search: Partial<OperLogSearchState>
): OperLogSearchFormState {
  return {
    title: search.title ?? '',
    operName: search.operName ?? '',
    businessType:
      search.businessType !== undefined ? String(search.businessType) : '',
    status: search.status !== undefined ? String(search.status) : '',
    beginTime: search.beginTime ?? '',
    endTime: search.endTime ?? '',
  }
}

/** URL search fields for the form; blank fields clear their filter. */
export function fromOperLogSearchForm(
  form: OperLogSearchFormState
): Partial<OperLogSearchState> {
  return {
    title: form.title || undefined,
    operName: form.operName || undefined,
    businessType:
      form.businessType === '' ? undefined : Number(form.businessType),
    status: form.status === '' ? undefined : Number(form.status),
    beginTime: form.beginTime || undefined,
    endTime: form.endTime || undefined,
  }
}
