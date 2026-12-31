// Change the operator password by setting VITE_OPERATOR_PASSWORD in your Vercel
// project env vars. Note: anything in a Vite client bundle can be read by a
// determined visitor, so this password only hides the Operator panel. Real
// data access is still enforced by Firebase sign-in + firestore.rules.
export const OPERATOR_PASSWORD: string =
  (import.meta.env.VITE_OPERATOR_PASSWORD as string | undefined) || '1234';

export const FINDER_CREDIT_DOLLARS = 2;

export interface FinderCredit {
  code: string;
  amount: number;
}

export function makeFinderCode(): string {
  return `DROP-${Math.floor(1000 + Math.random() * 9000)}`;
}
