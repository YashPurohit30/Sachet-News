'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import {
  $createParagraphNode,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  SELECTION_CHANGE_COMMAND,
} from '@payloadcms/richtext-lexical/lexical'
import { $createHeadingNode, $isHeadingNode } from '@payloadcms/richtext-lexical/lexical/rich-text'
import { $setBlocksType } from '@payloadcms/richtext-lexical/lexical/selection'
import { mergeRegister } from '@payloadcms/richtext-lexical/lexical/utils'

type Kind = 'p' | 'h2' | 'h3' | 'h4'
const KINDS: { k: Kind; label: string; title: string }[] = [
  { k: 'p', label: 'Text', title: 'Normal text' },
  { k: 'h2', label: 'H2', title: 'Heading 2 (large)' },
  { k: 'h3', label: 'H3', title: 'Heading 3 (medium)' },
  { k: 'h4', label: 'H4', title: 'Heading 4 (small)' },
]

/**
 * Small "Text · H2 · H3 · H4" bar that appears just above the line the cursor is in (Raghav: the heading box should
 * show where you tap, not only in the toolbar at the top). One tap changes that line; the keyboard stays open.
 */
export function BlockTypePickerPlugin({ anchorElem }: { anchorElem: HTMLElement }) {
  const [editor] = useLexicalComposerContext()
  const [state, setState] = useState<{ kind: Kind; top: number } | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  const compute = useCallback(() => {
    const root = editor.getRootElement()
    if (!editor.isEditable() || !root || !root.contains(document.activeElement)) return setState(null)
    editor.getEditorState().read(() => {
      const sel = $getSelection()
      if (!$isRangeSelection(sel)) return setState(null)
      const block = sel.anchor.getNode().getTopLevelElement()
      if (!block) return setState(null)
      const kind: Kind | null = $isHeadingNode(block) ? (block.getTag() as Kind) : $isParagraphNode(block) ? 'p' : null
      const el = editor.getElementByKey(block.getKey())
      if (!kind || !el || !['p', 'h2', 'h3', 'h4'].includes(kind)) return setState(null)
      if (getComputedStyle(anchorElem).position === 'static') anchorElem.style.position = 'relative'
      const a = anchorElem.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const h = barRef.current?.offsetHeight || 40
      // above the line; if there is no room (first line), just below it
      const above = r.top - a.top - h - 6
      setState({ kind, top: above > -4 ? above : r.bottom - a.top + 6 })
    })
  }, [editor, anchorElem])

  useEffect(() => {
    const root = editor.getRootElement()
    const onBlur = () => setTimeout(compute, 0)
    root?.addEventListener('focus', compute)
    root?.addEventListener('blur', onBlur)
    window.addEventListener('resize', compute)
    const off = mergeRegister(
      editor.registerUpdateListener(() => compute()),
      editor.registerCommand(SELECTION_CHANGE_COMMAND, () => { compute(); return false }, COMMAND_PRIORITY_LOW),
    )
    return () => { off(); root?.removeEventListener('focus', compute); root?.removeEventListener('blur', onBlur); window.removeEventListener('resize', compute) }
  }, [editor, compute])

  const apply = (k: Kind) => {
    editor.update(() => {
      const sel = $getSelection()
      if ($isRangeSelection(sel)) $setBlocksType(sel, () => (k === 'p' ? $createParagraphNode() : $createHeadingNode(k)))
    })
  }

  if (!state) return null
  return createPortal(
    <div ref={barRef} className="sn-btp" style={{ top: state.top }} role="toolbar" aria-label="Line style">
      {KINDS.map(({ k, label, title }) => (
        <button
          key={k}
          type="button"
          title={title}
          aria-pressed={state.kind === k}
          className={`sn-btp__b sn-btp__b--${k}${state.kind === k ? ' is-on' : ''}`}
          // act on press and keep the editor focused, so the phone keyboard stays open
          onPointerDown={(e) => { e.preventDefault(); apply(k) }}
          onMouseDown={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apply(k) } }}
        >
          {label}
        </button>
      ))}
    </div>,
    anchorElem,
  )
}
