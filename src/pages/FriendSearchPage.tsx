import { OutgoingRequests, UserSearch } from '../features/friends'

/** Вкладка «Поиск»: найти человека и увидеть, кого я уже позвал. */
export function FriendSearchPage() {
  return (
    <>
      <UserSearch />
      <OutgoingRequests />
    </>
  )
}
