/**
 * Answers given before the page's scripts were ready (a slow phone, a tap on a page that
 * has only just appeared). The browser shows them as chosen; this reads them back so they
 * are recorded too, instead of being silently dropped.
 *
 * Returns field name → value for every control that no longer matches the HTML it arrived with.
 */
export function earlyAnswers(root: ParentNode | null): Record<string, string> {
  const out: Record<string, string> = {};
  root?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea').forEach((e) => {
    if (e instanceof HTMLSelectElement) {
      const first = Array.from(e.options).find((o) => o.defaultSelected)?.value ?? e.options[0]?.value ?? '';
      if (e.value !== first) out[e.name] = e.value;
    } else if (e instanceof HTMLInputElement && (e.type === 'radio' || e.type === 'checkbox')) {
      if (e.checked && !e.defaultChecked) out[e.type === 'radio' ? e.name : `${e.name}:${e.value}`] = e.value;
    } else if (e.value !== e.defaultValue) out[e.name] = e.value;
  });
  return out;
}
