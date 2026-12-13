// frontend/src/components/class/outreach/OutreachEditors.tsx
//
// Writing tools of Mail & SMS:
//   VariableMenu   the list of {{variables}} (opens on "@" or "{{")
//   TokenField     subject line / SMS text with the same "@" menu
//   EmailEditor    simple rich text editor; variables are chips
//
// Typing "@" (or "{{") anywhere opens the menu; Enter / Tab / click puts the
// variable in. Clicking a chip lets you set what to show when the value is
// empty ("fallback"), or remove it.

'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FiBold,
  FiCode,
  FiItalic,
  FiLink,
  FiList,
  FiMinus,
  FiRotateCcw,
  FiType,
  FiUnderline,
} from 'react-icons/fi';
import { MdFormatListNumbered, MdFormatQuote } from 'react-icons/md';

import type { VariableKey } from '@/lib/class/classOutreachApi';
import { VARIABLES, chipHtml, fromEditorElement, toEditorHtml, variableLabel } from '@/lib/class/outreachText';
import styles from './outreach.module.css';

/* ------------------------------------------------------------ the menu */

export function filterVariables(query: string) {
  const q = query.toLowerCase().replace(/[\s_]/g, '');
  if (!q) return VARIABLES;
  return VARIABLES.filter(
    (v) => v.key.replace(/_/g, '').includes(q) || v.label.toLowerCase().replace(/\s/g, '').includes(q),
  );
}

export function VariableMenu({
  items,
  active,
  onPick,
  onHover,
  style,
  hint = true,
}: {
  items: typeof VARIABLES;
  active: number;
  onPick: (key: VariableKey) => void;
  onHover?: (index: number) => void;
  style?: React.CSSProperties;
  hint?: boolean;
}) {
  if (!items.length) return null;

  return (
    <div
      role="listbox"
      aria-label="Variables"
      style={style}
      className="absolute z-30 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
      onMouseDown={(e) => e.preventDefault()}
    >
      {hint && (
        <p className="border-b border-slate-100 bg-[#F5F8FB] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Insert a variable
        </p>
      )}
      <ul className="max-h-64 overflow-y-auto py-1">
        {items.map((v, index) => (
          <li key={v.key}>
            <button
              type="button"
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => onHover?.(index)}
              onClick={() => onPick(v.key)}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm ${
                index === active ? 'bg-[#EAF0F6] text-[#263D55]' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="font-semibold">
                <span className="text-[#D79A89]">@</span>
                {v.label}
              </span>
              <span className="truncate text-xs text-slate-400">{v.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Keyboard handling shared by the fields and the editor.
function useMenuKeys(open: boolean, count: number, pick: (index: number) => void, close: () => void) {
  const [active, setActive] = useState(0);

  useEffect(() => setActive(0), [count, open]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open || !count) return false;
    if (event.key === 'ArrowDown') setActive((a) => (a + 1) % count);
    else if (event.key === 'ArrowUp') setActive((a) => (a - 1 + count) % count);
    else if (event.key === 'Enter' || event.key === 'Tab') pick(active);
    else if (event.key === 'Escape') close();
    else return false;
    event.preventDefault();
    return true;
  };

  return { active, setActive, onKeyDown };
}

/* ------------------------------------------------- subject / sms field */

const TRIGGER = /(?:^|[\s(])(@|\{\{)([a-z_]*)$/i;

export function TokenField({
  value,
  onChange,
  multiline = false,
  rows = 6,
  placeholder,
  maxLength,
  id,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  id?: string;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [menu, setMenu] = useState<{ start: number; query: string } | null>(null);
  const items = menu ? filterVariables(menu.query) : [];

  const detect = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const caret = el.selectionStart ?? el.value.length;
    const match = TRIGGER.exec(el.value.slice(0, caret));
    setMenu(match ? { start: caret - match[1].length - match[2].length, query: match[2] } : null);
  };

  const insert = (key: VariableKey, replaceFrom?: number) => {
    const el = ref.current;
    if (!el) return;
    const caret = el.selectionStart ?? value.length;
    const from = replaceFrom ?? caret;
    const token = `{{${key}}}`;
    const next = value.slice(0, from) + token + value.slice(caret);
    onChange(next);
    setMenu(null);
    requestAnimationFrame(() => {
      el.focus();
      const at = from + token.length;
      el.setSelectionRange(at, at);
    });
  };

  const keys = useMenuKeys(Boolean(menu), items.length, (i) => insert(items[i].key, menu?.start), () => setMenu(null));

  const common = {
    ref,
    id,
    value,
    placeholder,
    maxLength,
    'aria-label': ariaLabel,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
      onChange(e.target.value);
      detect(e.target);
    },
    onKeyDown: (e: React.KeyboardEvent) => void keys.onKeyDown(e),
    onBlur: () => window.setTimeout(() => setMenu(null), 120),
    onClick: (e: React.MouseEvent<HTMLInputElement & HTMLTextAreaElement>) => detect(e.currentTarget),
    className:
      'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-hidden transition placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10',
  };

  return (
    <div className="relative">
      {multiline ? <textarea rows={rows} {...common} /> : <input type="text" {...common} />}
      {menu && (
        <VariableMenu
          items={items}
          active={keys.active}
          onHover={keys.setActive}
          onPick={(key) => insert(key, menu.start)}
          style={{ top: '100%', left: 0, marginTop: 6 }}
        />
      )}
    </div>
  );
}

// "+ Variable" button that inserts into a TokenField's value at the end.
export function VariableButton({ onPick, label = 'Variable' }: { onPick: (key: VariableKey) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const keys = useMenuKeys(open, VARIABLES.length, (i) => pick(VARIABLES[i].key), () => setOpen(false));

  function pick(key: VariableKey) {
    onPick(key);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => void keys.onKeyDown(e)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3A5A78] hover:border-[#3A5A78] hover:bg-[#F5F8FB]"
      >
        <span className="text-[#D79A89]">@</span> {label}
      </button>
      {open && (
        <VariableMenu
          items={VARIABLES}
          active={keys.active}
          onHover={keys.setActive}
          onPick={pick}
          style={{ top: '100%', right: 0, marginTop: 6 }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------ email editor */

interface Pos {
  top: number;
  left: number;
}

export function EmailEditor({
  value,
  onChange,
  placeholder = 'Write your email… Type @ to add a name, Student ID or other detail.',
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);
  const savedRange = useRef<Range | null>(null);

  const [menu, setMenu] = useState<{ node: Text | null; start: number; length: number; query: string; pos: Pos } | null>(null);
  const [chip, setChip] = useState<{ el: HTMLElement; pos: Pos; fallback: string } | null>(null);
  const [link, setLink] = useState<{ pos: Pos; url: string } | null>(null);
  const [state, setState] = useState<Record<string, boolean>>({});

  const items = menu ? filterVariables(menu.query) : [];

  // Outside value -> editor (a template was loaded, the draft was cleared ...).
  useLayoutEffect(() => {
    const el = editor.current;
    if (!el || value === lastEmitted.current) return;
    el.innerHTML = toEditorHtml(value);
    lastEmitted.current = value;
  }, [value]);

  // A click outside the editor closes its small windows.
  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(event.target as Node)) {
        setMenu(null);
        setChip(null);
        setLink(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      /* older browsers */
    }
  }, []);

  const emit = useCallback(() => {
    const el = editor.current;
    if (!el) return;
    // An editor with only an empty line counts as empty (shows the placeholder).
    if (!el.textContent?.trim() && !el.querySelector('[data-var],hr,li')) el.innerHTML = '';
    const html = fromEditorElement(el);
    lastEmitted.current = html;
    onChange(html);
  }, [onChange]);

  const relPos = (rect: DOMRect): Pos => {
    const box = wrap.current!.getBoundingClientRect();
    return { top: rect.bottom - box.top + 6, left: Math.max(8, Math.min(rect.left - box.left, box.width - 270)) };
  };

  const saveRange = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && editor.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
  };

  const restoreRange = () => {
    const sel = window.getSelection();
    editor.current?.focus();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const refreshState = () => {
    const q = (cmd: string) => {
      try {
        return document.queryCommandState(cmd);
      } catch {
        return false;
      }
    };
    let block = '';
    try {
      block = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
    } catch {
      /* ignore */
    }
    setState({
      bold: q('bold'),
      italic: q('italic'),
      underline: q('underline'),
      ul: q('insertUnorderedList'),
      ol: q('insertOrderedList'),
      h2: block === 'h2',
      quote: block === 'blockquote',
    });
  };

  const detect = () => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !sel.isCollapsed) return setMenu(null);
    const node = sel.anchorNode;
    if (!node || node.nodeType !== Node.TEXT_NODE || !editor.current?.contains(node)) return setMenu(null);

    const text = (node as Text).data.slice(0, sel.anchorOffset);
    const match = TRIGGER.exec(text);
    if (!match) return setMenu(null);

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    setMenu({
      node: node as Text,
      start: sel.anchorOffset - match[1].length - match[2].length,
      length: match[1].length + match[2].length,
      query: match[2],
      pos: relPos(rect.height ? rect : (node.parentElement as HTMLElement).getBoundingClientRect()),
    });
  };

  const placeChip = (key: VariableKey) => {
    const el = editor.current;
    if (!el) return;
    el.focus();

    const sel = window.getSelection()!;
    let range: Range;

    if (menu?.node && el.contains(menu.node)) {
      range = document.createRange();
      const end = Math.min(menu.node.data.length, menu.start + menu.length);
      range.setStart(menu.node, menu.start);
      range.setEnd(menu.node, end);
      range.deleteContents();
    } else if (savedRange.current && el.contains(savedRange.current.startContainer)) {
      range = savedRange.current;
      range.deleteContents();
    } else {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }

    const holder = document.createElement('span');
    holder.innerHTML = chipHtml(key);
    const chipNode = holder.firstChild as HTMLElement;
    const space = document.createTextNode(' ');
    range.insertNode(space);
    range.insertNode(chipNode);

    const after = document.createRange();
    after.setStartAfter(space);
    after.collapse(true);
    sel.removeAllRanges();
    sel.addRange(after);

    setMenu(null);
    emit();
  };

  const keys = useMenuKeys(Boolean(menu), items.length, (i) => placeChip(items[i].key), () => setMenu(null));

  const exec = (command: string, arg?: string) => {
    editor.current?.focus();
    document.execCommand(command, false, arg);
    emit();
    refreshState();
  };

  const toggleBlock = (tag: 'h2' | 'blockquote') => exec('formatBlock', state[tag === 'h2' ? 'h2' : 'quote'] ? 'p' : tag);

  const openLink = () => {
    saveRange();
    const sel = window.getSelection();
    const rect = sel && sel.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : editor.current!.getBoundingClientRect();
    const current = (sel?.anchorNode?.parentElement?.closest('a') as HTMLAnchorElement | null)?.getAttribute('href') ?? 'https://';
    setLink({ pos: relPos(rect), url: current });
  };

  const applyLink = () => {
    if (!link) return;
    const url = link.url.trim();
    restoreRange();
    if (!url || url === 'https://') document.execCommand('unlink');
    else if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) {
      const sel = window.getSelection();
      if (sel && sel.isCollapsed) document.execCommand('insertText', false, url);
      if (sel && sel.isCollapsed) {
        // select the text just typed so it becomes the link
        const r = sel.getRangeAt(0);
        const node = r.startContainer;
        if (node.nodeType === Node.TEXT_NODE) {
          const nr = document.createRange();
          nr.setStart(node, Math.max(0, r.startOffset - url.length));
          nr.setEnd(node, r.startOffset);
          sel.removeAllRanges();
          sel.addRange(nr);
        }
      }
      document.execCommand('createLink', false, url);
    }
    setLink(null);
    emit();
  };

  const onEditorClick = (event: React.MouseEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('span[data-var]');
    if (target) {
      setChip({ el: target, pos: relPos(target.getBoundingClientRect()), fallback: target.dataset.fallback ?? '' });
      return;
    }
    setChip(null);
    detect();
    refreshState();
  };

  const saveChip = (remove = false) => {
    if (!chip) return;
    if (remove) chip.el.remove();
    else {
      const key = chip.el.dataset.var as VariableKey;
      const holder = document.createElement('span');
      holder.innerHTML = chipHtml(key, chip.fallback.replace(/[{}|]/g, '').trim());
      chip.el.replaceWith(holder.firstChild!);
    }
    setChip(null);
    emit();
  };

  const tool = (active: boolean | undefined) =>
    `inline-grid h-9 min-w-9 place-items-center rounded-lg px-2 text-[15px] transition ${
      active ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-white hover:text-[#263D55]'
    }`;

  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div ref={wrap} className="relative rounded-2xl border border-slate-200 bg-white focus-within:border-[#3A5A78] focus-within:ring-4 focus-within:ring-[#3A5A78]/10">
      <div className="flex flex-wrap items-center gap-0.5 rounded-t-2xl border-b border-slate-100 bg-[#F5F8FB] px-2 py-1.5" role="toolbar" aria-label="Formatting">
        <button type="button" title="Bold (Ctrl+B)" aria-pressed={state.bold} onMouseDown={keep} onClick={() => exec('bold')} className={tool(state.bold)}>
          <FiBold />
        </button>
        <button type="button" title="Italic (Ctrl+I)" aria-pressed={state.italic} onMouseDown={keep} onClick={() => exec('italic')} className={tool(state.italic)}>
          <FiItalic />
        </button>
        <button type="button" title="Underline (Ctrl+U)" aria-pressed={state.underline} onMouseDown={keep} onClick={() => exec('underline')} className={tool(state.underline)}>
          <FiUnderline />
        </button>
        <span className="mx-1 h-5 w-px bg-slate-200" />
        <button type="button" title="Heading" aria-pressed={state.h2} onMouseDown={keep} onClick={() => toggleBlock('h2')} className={tool(state.h2)}>
          <FiType />
        </button>
        <button type="button" title="Bulleted list" aria-pressed={state.ul} onMouseDown={keep} onClick={() => exec('insertUnorderedList')} className={tool(state.ul)}>
          <FiList />
        </button>
        <button type="button" title="Numbered list" aria-pressed={state.ol} onMouseDown={keep} onClick={() => exec('insertOrderedList')} className={tool(state.ol)}>
          <MdFormatListNumbered />
        </button>
        <button type="button" title="Highlight box" aria-pressed={state.quote} onMouseDown={keep} onClick={() => toggleBlock('blockquote')} className={tool(state.quote)}>
          <MdFormatQuote />
        </button>
        <button type="button" title="Divider line" onMouseDown={keep} onClick={() => exec('insertHorizontalRule')} className={tool(false)}>
          <FiMinus />
        </button>
        <button type="button" title="Link" onMouseDown={keep} onClick={openLink} className={tool(false)}>
          <FiLink />
        </button>
        <button type="button" title="Clear formatting" onMouseDown={keep} onClick={() => exec('removeFormat')} className={tool(false)}>
          <FiRotateCcw />
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveRange();
          }}
          onClick={() => {
            const rect = wrap.current!.getBoundingClientRect();
            setMenu({ node: null, start: 0, length: 0, query: '', pos: { top: 46, left: Math.max(8, rect.width - 272) } });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3A5A78] hover:border-[#3A5A78]"
        >
          <FiCode aria-hidden="true" /> Variable
        </button>
      </div>

      <div
        ref={editor}
        className={styles.editor}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Email text"
        data-placeholder={placeholder}
        onInput={() => {
          emit();
          detect();
        }}
        onKeyDown={(e) => {
          if (keys.onKeyDown(e)) return;
          // Start an empty editor with a paragraph (so the first line is one too).
          if (editor.current && !editor.current.innerHTML && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
            document.execCommand('formatBlock', false, 'p');
          }
          // "Name ," -> "Name," : punctuation right after a chip eats the space.
          if (/^[,.!?;:)]$/.test(e.key)) {
            const sel = window.getSelection();
            const node = sel?.anchorNode;
            if (sel?.isCollapsed && node?.nodeType === Node.TEXT_NODE && sel.anchorOffset === 1) {
              const text = node as Text;
              if (text.data[0] === '\u00a0' && (text.previousSibling as HTMLElement | null)?.dataset?.var) text.deleteData(0, 1);
            }
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openLink();
          }
        }}
        onKeyUp={(e) => {
          if (!['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key) || !menu) refreshState();
        }}
        onMouseUp={saveRange}
        onClick={onEditorClick}
        onBlur={saveRange}
        onPaste={(e) => {
          // Pasted text keeps its lines but not foreign styles.
          e.preventDefault();
          const text = e.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, text);
        }}
      />

      {menu && (
        <VariableMenu items={items} active={keys.active} onHover={keys.setActive} onPick={placeChip} style={{ top: menu.pos.top, left: menu.pos.left }} />
      )}

      {chip && (
        <div
          className="absolute z-30 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10"
          style={{ top: chip.pos.top, left: chip.pos.left }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">@{variableLabel(chip.el.dataset.var ?? '')}</p>
          <label className="mt-2 block text-xs font-semibold text-slate-600">
            If it is empty for someone, show
            <input
              autoFocus
              value={chip.fallback}
              maxLength={60}
              onChange={(e) => setChip({ ...chip, fallback: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  saveChip();
                }
                if (e.key === 'Escape') setChip(null);
              }}
              placeholder="nothing (leave blank)"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-hidden focus:border-[#3A5A78]"
            />
          </label>
          <div className="mt-3 flex justify-between gap-2">
            <button type="button" onClick={() => saveChip(true)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50">
              Remove
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setChip(null)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-50">
                Close
              </button>
              <button type="button" onClick={() => saveChip()} className="rounded-lg bg-[#263D55] px-3 py-1.5 text-xs font-bold text-white">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {link && (
        <div className="absolute z-30 flex w-80 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl" style={{ top: link.pos.top, left: link.pos.left }}>
          <input
            autoFocus
            value={link.url}
            onChange={(e) => setLink({ ...link, url: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
              if (e.key === 'Escape') setLink(null);
            }}
            aria-label="Link address"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-hidden focus:border-[#3A5A78]"
          />
          <button type="button" onClick={applyLink} className="rounded-lg bg-[#263D55] px-3 text-xs font-bold text-white">
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
