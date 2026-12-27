import { FriendsList, IncomingRequests } from '../features/friends'

/** Вкладка «Друзья»: кто уже рядом и кто зовёт меня. */
export function FriendsPage() {
  return (
    <>
      <FriendsList />
      <IncomingRequests />
    </>
  )
}
