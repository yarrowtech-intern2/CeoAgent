import { useEffect, useState } from "react";

/** Cycles through `phrases`, typing and deleting each one. Falls back to
 * just showing the first phrase, statically, under prefers-reduced-motion. */
export function useTypewriter(phrases: string[], opts: { typeSpeed?: number; deleteSpeed?: number; pause?: number } = {}): string {
  const { typeSpeed = 22, deleteSpeed = 14, pause = 12000 } = opts;
  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(reduceMotion ? phrases[0] ?? "" : "");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduceMotion || phrases.length === 0) return;
    const current = phrases[index % phrases.length];
    let timeout: ReturnType<typeof setTimeout>;

    if (!deleting && text === current) {
      timeout = setTimeout(() => setDeleting(true), pause);
    } else if (deleting && text === "") {
      setDeleting(false);
      setIndex((i) => (i + 1) % phrases.length);
    } else {
      timeout = setTimeout(
        () => setText(deleting ? current.slice(0, text.length - 1) : current.slice(0, text.length + 1)),
        deleting ? deleteSpeed : typeSpeed,
      );
    }
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, deleting, index, phrases.join("|"), reduceMotion]);

  return text;
}
