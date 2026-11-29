import { Fragment } from 'react';

/**
 * The places where an e-mail address may be broken when its column is too narrow for it (a large text size on a phone): after the "@" and before each "." (Owner, 2026-10-26: break at a
 * reasonable point, never cut or lose a letter). `<wbr>` adds no character, so a copied address is whole; with no room even for one part, the line still breaks inside it
 * (`overflow-wrap: anywhere` of the page), so nothing is clipped.
 */
export function emailParts(address: string): string[] {
  const parts: string[] = [];
  let current = '';
  for (const char of address) {
    if (char === '.') {
      parts.push(current);
      current = char;
    } else if (char === '@') {
      parts.push(current + char);
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts.filter((part) => part !== '');
}

export function BreakableEmail({ address }: { address: string }) {
  return (
    <>
      {emailParts(address).map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          {part}
        </Fragment>
      ))}
    </>
  );
}
