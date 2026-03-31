/** Return the primary or first wallet for a user loaded from session */
export function getPrimaryWallet(appUser: any): { address: string } | null {
  if (!appUser?.wallets?.length) return null;
  return (
    appUser.wallets.find((w: any) => w.isPrimary) ?? appUser.wallets[0]
  );
}
