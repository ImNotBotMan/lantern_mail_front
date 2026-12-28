/** Вкладки профиля: друзья — первая; анкета друга — отдельный экран. */
export const profilePaths = {
  friends: '/profile',
  search: '/profile/search',
  about: '/profile/about',
  aboutEdit: '/profile/about/edit',
  settings: '/profile/settings',
  friend: (username: string) => `/profile/friends/${encodeURIComponent(username)}`,
} as const
