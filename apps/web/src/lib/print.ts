/**
 * Prints one element of the page and nothing else.
 *
 * A copy of the element is placed in a temporary #print-root container at the
 * top of <body>, and <html> gets `is-printing`; the rules in index.css (search
 * "Printing") remove everything else from the printed layout, so the rest of
 * the page can't add blank pages or shift the sheet. Elements with the
 * `print-only` class stay hidden on screen and appear only on paper.
 *
 * The copy is static HTML: render what should be printed (e.g. ✓ marks) from
 * React state rather than relying on live form-control state.
 */
export function printElement(element: HTMLElement | null) {
  if (!element) return;
  const root = document.documentElement;
  const container = document.createElement('div');
  container.id = 'print-root';
  container.dir = element.closest('[dir]')?.getAttribute('dir') ?? root.dir ?? 'ltr';
  container.lang = root.lang;
  const copy = element.cloneNode(true) as HTMLElement;
  copy.classList.add('print-target');
  container.appendChild(copy);
  document.body.prepend(container);
  root.classList.add('is-printing');

  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    root.classList.remove('is-printing');
    container.remove();
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  // Some browsers return from print() without firing afterprint.
  setTimeout(cleanup, 1000);
}
