import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api-error'
import { hashFileInWorker } from '@/lib/hash/hash-file'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  checkFileExists,
  instantUpload,
  uploadFile,
  uploadPolicyQueryOptions,
} from '../api'
import {
  BIZ_TYPE_OPTIONS,
  getUploadAccept,
  getUploadRejectionReason,
} from '../model'
import {
  startUpload,
  type UploadFlowApi,
  type UploadProgress,
} from '../upload-flow'

const uploadFlowApi: UploadFlowApi = {
  hash: hashFileInWorker,
  check: checkFileExists,
  instant: instantUpload,
  upload: uploadFile,
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUploaded: () => void
  defaultBizType?: string
  defaultBizId?: string
}

export function FileUploadDialog({
  open,
  onOpenChange,
  onUploaded,
  defaultBizType = 'other',
  defaultBizId,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [bizType, setBizType] = useState<string>(defaultBizType)
  const [bizId, setBizId] = useState<string>(defaultBizId ?? '')
  const [dragOver, setDragOver] = useState(false)
  const [rejection, setRejection] = useState<string | null>(null)
  const [progress, setProgress] = useState<UploadProgress>({
    phase: 'hashing',
    percent: 0,
  })
  const [uploading, setUploading] = useState(false)
  const uploadRef = useRef<ReturnType<typeof startUpload> | null>(null)
  const policyQuery = useQuery({ ...uploadPolicyQueryOptions, enabled: open })
  const policy = policyQuery.data
  const policyError = policyQuery.isError
    ? getApiErrorMessage(policyQuery.error, '加载失败')
    : null
  const pickerDisabled = uploading || !policy

  function openPicker() {
    if (pickerDisabled) return
    inputRef.current?.click()
  }

  useEffect(() => () => uploadRef.current?.abort(), [])

  // Aborting stops hashing and requests; an aborted upload reports nothing.
  function cancelUpload() {
    uploadRef.current?.abort()
    uploadRef.current = null
    setProgress({ phase: 'hashing', percent: 0 })
    setUploading(false)
  }

  function resetState() {
    setFile(null)
    setRejection(null)
    setProgress({ phase: 'hashing', percent: 0 })
    setUploading(false)
    setBizType(defaultBizType)
    setBizId(defaultBizId ?? '')
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleSelect(selected: File | null) {
    if (!selected || !policy) return

    const reason = getUploadRejectionReason(selected, policy)
    setRejection(reason)
    if (reason) {
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    setFile(selected)
  }

  function handleUpload() {
    if (!file) {
      toast.error('请选择文件')
      return
    }
    setUploading(true)
    uploadRef.current = startUpload(
      uploadFlowApi,
      {
        file,
        bizType,
        bizId: bizId.trim() || undefined,
        onProgress: setProgress,
      },
      {
        onUploaded: () => {
          uploadRef.current = null
          toast.success('上传成功')
          resetState()
          onOpenChange(false)
          onUploaded()
        },
        onError: (err) => {
          uploadRef.current = null
          toast.error(getApiErrorMessage(err, '上传失败'))
          setUploading(false)
        },
      }
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          cancelUpload()
          resetState()
        }
        onOpenChange(next)
      }}
    >
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>上传文件</DialogTitle>
        </DialogHeader>

        <div
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-6 text-center',
            dragOver ? 'border-primary bg-primary/5' : 'border-muted',
            (rejection || policyError) && 'border-destructive',
            pickerDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
          )}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            if (pickerDisabled) return
            handleSelect(e.dataTransfer.files?.[0] ?? null)
          }}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            openPicker()
          }}
          role='button'
          tabIndex={pickerDisabled ? -1 : 0}
          aria-disabled={pickerDisabled}
          aria-invalid={rejection ? true : undefined}
        >
          <Upload className='size-8 text-muted-foreground' />
          {file ? (
            <span className='text-sm font-medium'>{file.name}</span>
          ) : (
            <span className='text-sm text-muted-foreground'>
              点击选择或拖拽文件到此处
            </span>
          )}
          {rejection || policyError ? (
            <span role='alert' className='text-xs text-destructive'>
              {rejection ?? policyError}
            </span>
          ) : null}
          <input
            ref={inputRef}
            type='file'
            accept={policy ? getUploadAccept(policy) : undefined}
            disabled={pickerDisabled}
            className='hidden'
            onChange={(e) => handleSelect(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className='grid grid-cols-2 gap-3'>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='bizType'>业务类型</Label>
            <select
              id='bizType'
              className='h-9 rounded-md border bg-background px-3 text-sm'
              value={bizType}
              onChange={(e) => setBizType(e.target.value)}
            >
              {BIZ_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='bizId'>业务 ID (可选)</Label>
            <Input
              id='bizId'
              value={bizId}
              onChange={(e) => setBizId(e.target.value)}
              placeholder='关联业务对象 ID'
            />
          </div>
        </div>

        {uploading ? (
          <div className='flex items-center gap-2'>
            <div className='h-2 flex-1 overflow-hidden rounded-full bg-muted'>
              <div
                className='h-full bg-primary transition-all'
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <span className='w-10 text-right text-xs text-muted-foreground'>
              {progress.percent}%
            </span>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            variant='outline'
            onClick={() => {
              cancelUpload()
              onOpenChange(false)
            }}
          >
            取消
          </Button>
          <Button
            onClick={handleUpload}
            disabled={uploading || !file || !policy}
          >
            {uploading
              ? progress.phase === 'hashing'
                ? '校验中…'
                : '上传中…'
              : '上传'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
