import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Image,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
  Unlink,
  type LucideIcon,
} from 'lucide-react';
import { SearchableSelect } from './SearchableSelect.tsx';
import { sanitizeHtml } from '../../utils/sanitizeHtml.ts';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  label?: string;
  minHeight?: number;
}

interface ToolbarButtonProps {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ label, icon: Icon, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-(--theme-text-muted) transition hover:border-(--theme-border) hover:bg-(--theme-surface) hover:text-(--theme-text) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary)"
  >
    <Icon className="h-4 w-4" aria-hidden="true" />
  </button>
);

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  label,
  minHeight = 220,
}) => {
  const [sourceMode, setSourceMode] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || sourceMode || document.activeElement === editor) return;

    const safeHtml = sanitizeHtml(value);
    if (editor.innerHTML !== safeHtml) editor.innerHTML = safeHtml;
  }, [sourceMode, value]);

  const emitChanges = () => {
    const editor = editorRef.current;
    if (editor) onChange(sanitizeHtml(editor.innerHTML));
  };

  const execute = (command: string, argument?: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    document.execCommand(command, false, argument);
    emitChanges();
  };

  const rememberSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editorRef.current?.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection) return;

    editor.focus();
    if (savedRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
  };

  const insertLink = () => {
    const url = window.prompt('آدرس لینک را وارد کنید:');
    if (url?.trim()) execute('createLink', url.trim());
  };

  const insertImage = () => {
    const url = window.prompt('آدرس تصویر را وارد کنید:');
    if (url?.trim()) execute('insertImage', url.trim());
  };

  const insertTable = () => {
    execute(
      'insertHTML',
      '<table><thead><tr><th>عنوان ستون</th><th>عنوان ستون</th><th>عنوان ستون</th></tr></thead><tbody><tr><td>متن</td><td>متن</td><td>متن</td></tr><tr><td>متن</td><td>متن</td><td>متن</td></tr></tbody></table>',
    );
  };

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <p className="text-xs font-semibold text-(--theme-text)">{label}</p>
      )}
      <div className="overflow-hidden rounded-2xl border border-(--theme-input-border) bg-(--theme-input-bg) shadow-sm focus-within:border-(--theme-primary) focus-within:ring-2 focus-within:ring-(--theme-primary)/15">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--theme-border) bg-(--theme-surface-muted) p-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            <div role="group" aria-label="ساختار متن" className="flex items-center gap-1">
              <SearchableSelect
                ariaLabel="نوع پاراگراف"
                value=""
                placeholder="پاراگراف / تیتر"
                onMouseDown={rememberSelection}
                onChange={(value) => {
                  if (!value) return;
                  restoreSelection();
                  execute('formatBlock', value);
                }}
                options={[
                  { value: '<p>', label: 'پاراگراف' },
                  { value: '<h2>', label: 'تیتر اصلی' },
                  { value: '<h3>', label: 'تیتر بخش' },
                  { value: '<h4>', label: 'تیتر کوچک' },
                  { value: '<blockquote>', label: 'نقل‌قول' },
                  { value: '<pre>', label: 'کد' },
                ]}
                compact
                className="max-w-36"
                buttonClassName="h-8 min-h-0 rounded-lg border-(--theme-border) bg-(--theme-surface) px-2 text-[11px] font-medium text-(--theme-text)"
              />
            </div>

            <span className="mx-1 h-6 w-px bg-(--theme-border)" aria-hidden="true" />

            <div role="group" aria-label="قالب‌بندی متن" className="flex items-center gap-0.5">
              <ToolbarButton label="پررنگ" icon={Bold} onClick={() => execute('bold')} />
              <ToolbarButton label="ایتالیک" icon={Italic} onClick={() => execute('italic')} />
              <ToolbarButton label="زیرخط‌دار" icon={Underline} onClick={() => execute('underline')} />
              <ToolbarButton label="خط‌خورده" icon={Strikethrough} onClick={() => execute('strikeThrough')} />
              <ToolbarButton label="پاک‌کردن قالب‌بندی" icon={RemoveFormatting} onClick={() => execute('removeFormat')} />
            </div>

            <span className="mx-1 h-6 w-px bg-(--theme-border)" aria-hidden="true" />

            <div role="group" aria-label="فهرست‌ها و بلوک‌ها" className="flex items-center gap-0.5">
              <ToolbarButton label="فهرست نشانه‌دار" icon={List} onClick={() => execute('insertUnorderedList')} />
              <ToolbarButton label="فهرست شماره‌دار" icon={ListOrdered} onClick={() => execute('insertOrderedList')} />
              <ToolbarButton label="نقل‌قول" icon={Quote} onClick={() => execute('formatBlock', '<blockquote>')} />
              <ToolbarButton label="خط جداکننده" icon={Minus} onClick={() => execute('insertHorizontalRule')} />
            </div>

            <span className="mx-1 h-6 w-px bg-(--theme-border)" aria-hidden="true" />

            <div role="group" aria-label="رسانه و پیوند" className="flex items-center gap-0.5">
              <ToolbarButton label="افزودن پیوند" icon={Link2} onClick={insertLink} />
              <ToolbarButton label="حذف پیوند" icon={Unlink} onClick={() => execute('unlink')} />
              <ToolbarButton label="افزودن تصویر" icon={Image} onClick={insertImage} />
              <ToolbarButton label="افزودن جدول" icon={Table2} onClick={insertTable} />
            </div>
          </div>

          <div role="group" aria-label="تاریخچه و کد HTML" className="flex shrink-0 items-center gap-1">
            <ToolbarButton label="واگرد" icon={Undo2} onClick={() => execute('undo')} />
            <ToolbarButton label="ازنو" icon={Redo2} onClick={() => execute('redo')} />
            <button
              type="button"
              onClick={() => setSourceMode((current) => !current)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-(--theme-border) bg-(--theme-surface) px-2.5 text-[11px] font-semibold text-(--theme-text) transition hover:border-(--theme-primary)/40 hover:text-(--theme-primary-ink)"
            >
              <Code className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sourceMode ? 'نمای بصری' : 'کد HTML'}</span>
            </button>
          </div>
        </div>

        {sourceMode ? (
          <textarea
            aria-label={label ? `${label} - کد HTML` : 'کد HTML محتوا'}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            style={{ minHeight }}
            dir="ltr"
            spellCheck={false}
            className="w-full resize-y bg-slate-950 p-4 font-mono text-xs leading-6 text-emerald-300 outline-none"
          />
        ) : (
          <div
            ref={editorRef}
            role="textbox"
            aria-label={label || 'محتوای متنی'}
            aria-multiline="true"
            contentEditable
            suppressContentEditableWarning
            dir="auto"
            spellCheck
            onInput={emitChanges}
            onBlur={() => {
              const editor = editorRef.current;
              if (!editor) return;
              const safeHtml = sanitizeHtml(editor.innerHTML);
              if (editor.innerHTML !== safeHtml) editor.innerHTML = safeHtml;
              onChange(safeHtml);
            }}
            onPaste={(event) => {
              const html = event.clipboardData.getData('text/html');
              if (!html) return;
              event.preventDefault();
              execute('insertHTML', sanitizeHtml(html));
            }}
            style={{ minHeight }}
            className="cms-rich-content w-full px-4 py-3.5 text-sm text-(--theme-input-text) outline-none"
          />
        )}
      </div>
      <p className="text-[10px] leading-5 text-(--theme-text-muted)">
        از فهرست برای ساخت تیتر استفاده کنید؛ محتوای چسبانده‌شده پیش از ثبت پاک‌سازی می‌شود.
      </p>
    </div>
  );
};
