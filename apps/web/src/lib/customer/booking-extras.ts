import type { PublicSlideImage } from '@lucy-spa/contracts';
import { parsePublicServices } from '../public-site-core';
import { servicePicture } from '../service-pictures';

/**
 * What the booking's service rows borrow from the public catalog (Owner, 2026-11-01): a small picture and the catalog's own description, matched to a booking service by its exact code. The booking API answers only
 * names, times and prices, and nothing is invented here: the picture is the Owner's photo of that service, else the bundled illustration of that exact code (never a group's stand-in); the description is the catalog's
 * text, or none. A read that fails, or a service the catalog does not list, leaves the row with the compact placeholder and no description.
 */
export interface ServiceExtra {
  image: PublicSlideImage | null;
  description: string | null;
}

export function extrasByCode(answer: unknown): Map<string, ServiceExtra> {
  const extras = new Map<string, ServiceExtra>();
  const parsed = parsePublicServices(answer);
  if (!parsed) return extras;
  for (const group of parsed.groups) {
    for (const service of group.services) {
      const description = service.description?.trim() ? service.description.trim() : null;
      extras.set(service.code, { image: servicePicture(service), description });
    }
  }
  return extras;
}

const reads = new Map<string, Promise<Map<string, ServiceExtra>>>();

/** One read of the public services per language for the life of the page; it never rejects (an empty map is the answer to a failure) and never carries the visitor's cookie. */
export function readServiceExtras(
  locale: 'vi' | 'en',
  fetcher: typeof fetch = fetch,
): Promise<Map<string, ServiceExtra>> {
  let read = reads.get(locale);
  if (!read) {
    read = fetcher(`/api/v1/public/services?locale=${locale}`, {
      credentials: 'omit',
      headers: { accept: 'application/json' },
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((answer: unknown) => extrasByCode(answer))
      .catch(() => new Map<string, ServiceExtra>());
    reads.set(locale, read);
    // an empty answer may be a failure: let the next visit try again
    void read.then((map) => {
      if (map.size === 0) reads.delete(locale);
    });
  }
  return read;
}
