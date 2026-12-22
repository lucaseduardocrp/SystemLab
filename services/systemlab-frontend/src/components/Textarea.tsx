import { forwardRef, type TextareaHTMLAttributes } from 'react';
import './textarea.css';

/** The text area of the app: tall enough to write in, with the focus ring of every other field. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={`textarea${className ? ` ${className}` : ''}`} {...props} />
));
Textarea.displayName = 'Textarea';
