import { getCurrentUser } from "../current-user";
import { AccountMenuButton, AccountMenuDropdown } from "./account-menu-dropdown";

/** Top bar account menu. Reads the session, so render it inside <Suspense> with `AccountMenuPlaceholder`. */
export async function AccountMenu() {
  const user = await getCurrentUser();
  return <AccountMenuDropdown email={user.email} />;
}

/** Same size as the menu button, so the top bar does not shift while the session loads. */
export function AccountMenuPlaceholder() {
  return <AccountMenuButton initial="" disabled />;
}
