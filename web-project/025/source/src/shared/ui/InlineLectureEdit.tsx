import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Item } from '../types'

export type TextPath = (string | number)[]
export type PhotoTarget = { story: number; plate: number } | { card: string }
export type InlineChange =
  | { kind: 'text'; path: TextPath; value: string }
  | { kind: 'photo'; target: PhotoTarget; ref: string; upload?: { item: string; name: string; data: string; alt: string } }

export interface InlineEditor {
  active: string | null
  open: (key: string) => void
  close: () => void
  save: (change: InlineChange) => Promise<void>
}

function EditTarget({ editor, id, label, view, children }: {
  editor: InlineEditor; id: string; label: string; view: ReactNode; children: ReactNode
}) {
  const active = editor.active === id
  const disabled = Boolean(editor.active) && !active
  const target = useRef<HTMLDivElement>(null)
  const wasActive = useRef(false)
  useEffect(() => {
    if (!active && wasActive.current) target.current?.focus({ preventScroll: true })
    wasActive.current = active
  }, [active])

  if (active) return children
  return <div ref={target} className="lecture-edit-target" role="button" tabIndex={disabled ? -1 : 0}
    aria-disabled={disabled || undefined} aria-label={`${label} 편집`}
    onClick={() => { if (!disabled) editor.open(id) }}
    onKeyDown={(event) => {
      if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        editor.open(id)
      }
    }}>{view}</div>
}

function EditForm({ editor, label, submit, children, disabled }: {
  editor: InlineEditor; label: string; submit: () => Promise<void>; children: ReactNode; disabled?: boolean
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  return (
    <form className="lecture-edit-form no-print" aria-label={label} onSubmit={async (event) => {
      event.preventDefault()
      if (saving || disabled) return
      setError('')
      setSaving(true)
      try {
        await submit()
        editor.close()
      } catch (e) {
        setError((e as Error).message)
        setSaving(false)
      }
    }}>
      <fieldset disabled={saving}>
        {children}
        {error && <p className="lecture-edit-error" role="alert">{error}</p>}
        <div className="lecture-edit-actions">
          <button className="btn" type="submit" disabled={disabled}>{saving ? '저장 중' : '저장'}</button>
          <button className="btn-line" type="button" onClick={editor.close}>취소</button>
        </div>
      </fieldset>
    </form>
  )
}

function TextForm({ editor, label, path, original }: {
  editor: InlineEditor; label: string; path: TextPath; original: string
}) {
  const [value, setValue] = useState(original)
  return <EditForm editor={editor} label={label} disabled={value.trim() === original.trim()}
    submit={() => editor.save({ kind: 'text', path, value })}>
    <label>{label}<textarea autoFocus value={value} onChange={(e) => setValue(e.target.value)}
      rows={original.length > 160 || original.includes('\n') ? 7 : 3} /></label>
  </EditForm>
}

export function InlineText({ editor, path, label, value, children }: {
  editor: InlineEditor; path: TextPath; label: string; value: string; children: ReactNode
}) {
  return <EditTarget editor={editor} id={path.join('.')} label={label} view={children}>
    <TextForm editor={editor} label={label} path={path} original={value} />
  </EditTarget>
}

function toBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('사진 파일을 읽을 수 없습니다.'))
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.readAsDataURL(file)
  })
}

function PhotoForm({ editor, target, items, original }: {
  editor: InlineEditor; target: PhotoTarget; items: Item[]; original?: string
}) {
  const choices = items.filter((item) => !('card' in target) || target.card === item.id)
  const inputId = useId()
  const [ref, setRef] = useState(original ?? '')
  const [file, setFile] = useState<File>()
  const [uploadItem, setUploadItem] = useState(original?.split('/')[0] ?? choices[0]?.id ?? '')
  const [alt, setAlt] = useState('')
  const disabled = file ? !uploadItem : !ref || ref === original
  return <EditForm editor={editor} label="사진 편집" disabled={disabled} submit={async () => {
    if (file && file.size > 15 * 1024 * 1024 * 3 / 4 - 4096) throw new Error('사진은 약 11MB까지 올릴 수 있습니다.')
    await editor.save({ kind: 'photo', target, ref, ...(file && {
      upload: { item: uploadItem, name: file.name, data: await toBase64(file), alt },
    }) })
  }}>
    <div className="lecture-edit-field">
      <label htmlFor={`${inputId}-photo`}>소장품 사진</label>
      <select id={`${inputId}-photo`} autoFocus disabled={Boolean(file)} value={ref} onChange={(event) => setRef(event.target.value)}>
        <option value="">사진을 골라 주세요</option>
        {choices.filter((item) => item.images.length).map((item) => <optgroup key={item.id} label={item.title.korean || item.id}>
          {item.images.map((image) => <option key={image.file} value={`${item.id}/${image.file}`}>{image.korean || image.title || image.file}</option>)}
        </optgroup>)}
      </select>
    </div>
    <label>사진 파일 올리기<input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(event) => setFile(event.target.files?.[0])} /></label>
    {file && <>
      {choices.length > 1 && <div className="lecture-edit-field">
        <label htmlFor={`${inputId}-item`}>사진을 올릴 소장품</label>
        <select id={`${inputId}-item`} value={uploadItem} onChange={(event) => setUploadItem(event.target.value)}>
          {choices.map((item) => <option key={item.id} value={item.id}>{item.title.korean || item.id}</option>)}
        </select>
      </div>}
      <label>사진 설명 (선택)<textarea value={alt} onChange={(event) => setAlt(event.target.value)} rows={2} /></label>
    </>}
  </EditForm>
}

export function InlinePhoto({ editor, target, items, value, children }: {
  editor: InlineEditor; target: PhotoTarget; items: Item[]; value?: string; children: ReactNode
}) {
  const id = 'card' in target ? `cover.${target.card}` : `plate.${target.story}.${target.plate}`
  return <EditTarget editor={editor} id={id} label="사진" view={children}>
    <PhotoForm editor={editor} target={target} items={items} original={value} />
  </EditTarget>
}
