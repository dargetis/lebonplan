"use client";

import React, { useRef, useEffect, useCallback } from 'react';
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, Link, Eraser, Heading1, Heading2, Heading3, Pilcrow } from 'lucide-react';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  minHeight?: string;
}

/**
 * Éditeur WYSIWYG (contentEditable) qui stocke le contenu en HTML.
 * Sans react-quill pour éviter findDOMNode (React 18).
 */
export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Saisissez le contenu...',
  label,
  className = '',
  minHeight = '160px',
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const next = value || '';
    if (el.innerHTML !== next) {
      el.innerHTML = next;
    }
  }, [value]);

  const handleInput = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    isInternalChange.current = true;
    onChange(el.innerHTML || '');
  }, [onChange]);

  const exec = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value);
    handleInput();
  }, [handleInput]);

  const addLink = useCallback(() => {
    const url = globalThis.prompt('URL du lien:');
    if (url) exec('createLink', url);
  }, [exec]);

  const formatBlock = useCallback((tagName: string) => {
    const el = editorRef.current;
    if (!el) return;
    const value = tagName.startsWith('<') ? tagName : `<${tagName}>`;
    document.execCommand('formatBlock', false, value);
    handleInput();
  }, [handleInput]);

  // Empêcher les boutons de prendre le focus (préserve la sélection dans contentEditable)
  const keepEditorFocus = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div className={`form-control w-full ${className}`}>
      {label && (
        <label className="label">
          <span className="label-text">{label}</span>
        </label>
      )}
      <div className="rich-text-editor-wrapper rounded-lg border border-base-300 overflow-hidden bg-base-100">
        <div className="flex flex-wrap gap-1 p-2 border-b border-base-300 bg-base-200" onMouseDown={keepEditorFocus}>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => formatBlock('h1')} title="Titre 1 (H1)" aria-label="Titre H1">
            <Heading1 size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => formatBlock('h2')} title="Titre 2 (H2)" aria-label="Titre H2">
            <Heading2 size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => formatBlock('h3')} title="Titre 3 (H3)" aria-label="Titre H3">
            <Heading3 size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => formatBlock('p')} title="Paragraphe" aria-label="Paragraphe">
            <Pilcrow size={16} />
          </button>
          <span className="w-px h-6 bg-base-300 self-center" aria-hidden />
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('bold')} title="Gras" aria-label="Gras">
            <Bold size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('italic')} title="Italique" aria-label="Italique">
            <Italic size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('underline')} title="Souligner" aria-label="Souligner">
            <Underline size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('strikeThrough')} title="Barré" aria-label="Barré">
            <Strikethrough size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('insertUnorderedList')} title="Liste à puces" aria-label="Liste à puces">
            <List size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('insertOrderedList')} title="Liste numérotée" aria-label="Liste numérotée">
            <ListOrdered size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={addLink} title="Lien" aria-label="Lien">
            <Link size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => exec('removeFormat')} title="Effacer le format" aria-label="Effacer le format">
            <Eraser size={16} />
          </button>
        </div>
        <div
          ref={editorRef}
          contentEditable
          className="p-3 min-h-[120px] outline-none text-base-content bg-base-100 prose prose-sm max-w-none [&_a]:link [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
          style={{ minHeight }}
          data-placeholder={placeholder}
          onInput={handleInput}
          suppressContentEditableWarning
        />
      </div>
    </div>
  );
};
