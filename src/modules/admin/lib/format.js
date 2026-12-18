/** The name to show for a user: display name, else the email. */
export function displayName(user) {
  return user?.displayName || user?.email || ''
}
