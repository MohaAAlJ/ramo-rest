import { useState } from 'react';
import { X } from 'lucide-react';
import { Field } from '../components/ui';

export default function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState('');

  /** Splits on Latin and Arabic commas, so pasted lists work too. */
  const add = (value: string) => {
    const added = value.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean);
    if (added.length) onChange([...new Set([...tags, ...added])]);
    setText('');
  };

  return (
    <div className="field-wide tag-input">
      <Field label="الوسوم" hint="اكتب الوسم واضغط Enter أو فاصلة. مثال: دجاج، بالفرن">
        <input value={text} maxLength={40} enterKeyHint="done" onBlur={() => add(text)}
          onChange={(event) => (/[,،]/.test(event.target.value) ? add(event.target.value) : setText(event.target.value))}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            add(text);
          }} />
      </Field>
      {tags.length > 0 && (
        <ul className="chips tag-list" aria-label="الوسوم المضافة">
          {tags.map((tag) => (
            <li key={tag} className="chip">{tag}
              <button type="button" onClick={() => onChange(tags.filter((other) => other !== tag))} aria-label={`إزالة وسم ${tag}`}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
