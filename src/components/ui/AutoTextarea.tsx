/**
 * A text box that grows with its text. A long line wraps and stays in view, so
 * any word can be tapped directly instead of scrolling the line sideways.
 */
import { useEffect, useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";
import { S } from "../../styles/styles";

export function AutoTextarea({
  style,
  focusOnMount = false,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Take focus when shown, with the cursor after the text, ready to type. */
  focusOnMount?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const borders = el.offsetHeight - el.clientHeight;
    el.style.height = `${el.scrollHeight + borders}px`;
  }, [props.value]);

  useEffect(() => {
    const el = ref.current;
    if (!focusOnMount || !el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [focusOnMount]);

  return <textarea ref={ref} rows={1} {...props} style={{ ...style, ...S.textarea }} />;
}
