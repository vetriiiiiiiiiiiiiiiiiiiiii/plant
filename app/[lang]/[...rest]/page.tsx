import { notFound } from 'next/navigation';

/** Deeper unknown addresses, so they get the site's own not-found page in the right language. */
export default function Rest() {
  notFound();
}
