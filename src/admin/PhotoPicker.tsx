import { useRef, useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Trash2, Upload } from 'lucide-react';
import { Field } from '../components/ui';
import { errorMessage, uploadProductImage } from '../lib/api';

const IMAGE_TYPES = ['image/webp', 'image/jpeg', 'image/png'];
const MAX_BYTES = 5 * 1024 * 1024;
const isImageUrl = (value: string) => value.startsWith('/images/') || value.startsWith('https://');

/** `onChange` takes an updater because uploads finish later, when the list may have changed. */
export default function PhotoPicker({ images, onChange, onUploading }: {
  images: string[]; onChange: (update: (images: string[]) => string[]) => void; onUploading: (uploading: boolean) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Dismissing the file picker fires a bubbling `cancel`, which the surrounding <dialog> would treat as Escape.
  useEffect(() => {
    const input = fileInput.current;
    const stop = (event: Event) => event.stopPropagation();
    input?.addEventListener('cancel', stop);
    return () => input?.removeEventListener('cancel', stop);
  }, []);

  const append = (image: string) => onChange((current) => (current.includes(image) ? current : [...current, image]));

  const upload = async (files: File[]) => {
    const valid = files.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_BYTES);
    setError(valid.length < files.length ? 'نقبل صور WebP أو JPEG أو PNG، وحجم كل صورة 5 ميجابايت كحد أقصى.' : '');
    if (!valid.length) return;
    setUploading(true);
    onUploading(true);
    try {
      for (const file of valid) append(await uploadProductImage(file));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUploading(false);
      onUploading(false);
    }
  };

  const addUrl = () => {
    const value = url.trim();
    if (!value) return;
    if (!isImageUrl(value)) { setError('رابط الصورة لازم يبدأ بـ \u2066https://\u2069 أو \u2066/images/\u2069'); return; }
    append(value);
    setUrl('');
    setError('');
  };

  const move = (index: number, step: number) => onChange((current) => {
    const next = [...current];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    return next;
  });

  return (
    <div className="photo-picker">
      {images.length > 0 && (
        <ul className="photo-list">
          {images.map((image, index) => (
            <li key={image}>
              <img src={image} alt={`صورة ${index + 1}`} />
              {index === 0 && <span className="photo-main">الرئيسية</span>}
              <div>
                <button type="button" className="icon-btn" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`تقديم صورة ${index + 1}`}><ArrowRight size={18} /></button>
                <button type="button" className="icon-btn" disabled={index === images.length - 1} onClick={() => move(index, 1)} aria-label={`تأخير صورة ${index + 1}`}><ArrowLeft size={18} /></button>
                <button type="button" className="icon-btn icon-danger" onClick={() => onChange((current) => current.filter((other) => other !== image))} aria-label={`إزالة صورة ${index + 1}`}><Trash2 size={18} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="photo-add">
        <button type="button" className="btn btn-ghost" disabled={uploading} onClick={() => fileInput.current?.click()}><Upload size={18} />{uploading ? 'جاري الرفع...' : 'رفع صور'}</button>
        <input ref={fileInput} type="file" hidden multiple accept={IMAGE_TYPES.join(',')} aria-label="رفع صور"
          onChange={(event) => { void upload([...(event.target.files ?? [])]); event.target.value = ''; }} />
        <Field label="أو أضف رابط صورة">
          <input dir="ltr" value={url} placeholder="https://" onBlur={addUrl} onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addUrl(); } }} />
        </Field>
        <button type="button" className="btn btn-ghost" onClick={addUrl}>إضافة الرابط</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
