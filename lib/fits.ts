/**
 * Calls `check` again whenever words may have changed size: window resized, fonts
 * arrived, or the reader enlarged the text. Layouts that place words over a picture
 * use it to switch to a plainer arrangement instead of cutting anything off.
 */
export function whenSizeChanges(watch: (Element | null | undefined)[], check: () => void) {
  let raf = 0;
  const run = () => {
    raf ||= requestAnimationFrame(() => {
      raf = 0;
      check();
    });
  };
  const ro = new ResizeObserver(run);
  watch.forEach((e) => e && ro.observe(e));
  addEventListener('resize', run);
  document.fonts?.ready.then(run);
  check();
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('resize', run);
  };
}
