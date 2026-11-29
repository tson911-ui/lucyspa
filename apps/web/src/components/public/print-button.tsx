'use client';

import { Button } from '@lucy-spa/ui';

/**
 * "In phiếu nhận hàng" (42 PNG pair) and "In hóa đơn" (15 PNG pair): opens the browser's print dialog for the page. It is the only client part of the ticket page, and it changes
 * nothing on the server: the ticket prints without the site chrome (pages-v2.css), so the paper is the ticket alone.
 */
export function PrintButton({
  label,
  variant = 'primary',
  size = 'lg',
}: {
  label: string;
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg';
}) {
  return (
    <Button variant={variant} size={size} icon="printer" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
