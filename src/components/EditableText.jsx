import React, { useEffect, useState } from 'react'

/**
 * Inline live text editor.
 * Renders plain semantic markup during normal viewing;
 * when Live Edit Mode is active, lets the user click any text on the page to edit & auto-save.
 */
export default function EditableText({
  value = '',
  onSave,
  editMode = false,
  as: Tag = 'span',
  multiline = false,
  className = '',
  placeholder = 'Click to edit...',
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    setDraft(value)
  }, [value])

  useEffect(() => {
    if (!editMode) setEditing(false)
  }, [editMode])

  if (!editMode) {
    return <Tag className={className}>{value}</Tag>
  }

  const commit = () => {
    setEditing(false)
    const next = String(draft ?? '')
    if (next !== value && onSave) {
      onSave(next)
    }
  }

  if (editing) {
    const sharedCls =
      'w-full min-w-[140px] rounded-lg border border-sky-400 bg-white dark:bg-[#050814] px-2.5 py-1 text-ink-900 dark:text-paper-50 shadow-lg focus:outline-none focus:ring-2 focus:ring-sky-400 text-inherit font-inherit leading-snug'
    return multiline ? (
      <textarea
        autoFocus
        rows={3}
        value={draft}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            commit()
          }
        }}
        className={sharedCls}
      />
    ) : (
      <input
        type="text"
        autoFocus
        value={draft}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setDraft(value)
            setEditing(false)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          }
        }}
        className={sharedCls}
      />
    )
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      title="Click to edit text inline"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setDraft(value)
        setEditing(true)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setDraft(value)
          setEditing(true)
        }
      }}
      className={`${className} cursor-text rounded-md outline-dashed outline-1 outline-sky-400/75 bg-sky-500/[0.07] hover:bg-sky-500/15 px-1 -mx-0.5 transition-colors`}
    >
      {value || placeholder}
    </Tag>
  )
}
