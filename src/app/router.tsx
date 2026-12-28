import { Navigate } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'

import { AppLayout } from './layout/AppLayout'
import { AuthLayout } from './layout/AuthLayout'
import { profilePaths } from '../features/friends/paths'
import { CityRequired, GuestOnly, RequireAuth } from '../features/session'
import { AboutEditPage } from '../pages/AboutEditPage'
import { AboutPage } from '../pages/AboutPage'
import { ChatPage } from '../pages/ChatPage'
import { ChatsPage } from '../pages/ChatsPage'
import { CityPage } from '../pages/CityPage'
import { CollectionPage } from '../pages/CollectionPage'
import { DeskPage } from '../pages/DeskPage'
import { FriendProfilePage } from '../pages/FriendProfilePage'
import { FriendSearchPage } from '../pages/FriendSearchPage'
import { FriendsPage } from '../pages/FriendsPage'
import { InboxPage } from '../pages/InboxPage'
import { LetterEditorPage } from '../pages/LetterEditorPage'
import { LetterPage } from '../pages/LetterPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfileLayout } from '../pages/ProfileLayout'
import { RegisterPage } from '../pages/RegisterPage'
import { SentPage } from '../pages/SentPage'
import { SettingsPage } from '../pages/SettingsPage'
import { StampGenerationPage } from '../pages/StampGenerationPage'

/**
 * Все маршруты объявлены здесь. Модуль фичи правит только свой маршрут и свою страницу,
 * поэтому параллельная работа над фичами не конфликтует в этом файле.
 *
 * Защита — двумя guard'ами: `RequireAuth` закрывает экраны продукта, `GuestOnly` уводит
 * авторизованного пользователя со страниц входа и регистрации.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      {
        // Шаг выбора города: уже требует входа, но ещё не продукт
        path: 'city',
        element: <AuthLayout />,
        children: [{ index: true, element: <CityPage /> }],
      },
      {
        // Продукт без города недоступен: guard уводит на /city
        element: <CityRequired />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <DeskPage /> },
              { path: 'inbox', element: <InboxPage /> },
              { path: 'sent', element: <SentPage /> },
              { path: 'chats', element: <ChatsPage /> },
              { path: 'chats/:id', element: <ChatPage /> },
              {
                path: 'profile',
                element: <ProfileLayout />,
                children: [
                  { index: true, element: <FriendsPage /> },
                  { path: 'search', element: <FriendSearchPage /> },
                  { path: 'about', element: <AboutPage /> },
                  { path: 'about/edit', element: <AboutEditPage /> },
                  { path: 'settings', element: <SettingsPage /> },
                ],
              },
              { path: 'profile/friends/:username', element: <FriendProfilePage /> },
              // Прежние адреса: закладки и ссылки не должны ломаться
              { path: 'friends', element: <Navigate to={profilePaths.friends} replace /> },
              { path: 'account', element: <Navigate to={profilePaths.settings} replace /> },
              { path: 'collection', element: <CollectionPage /> },
              { path: 'collection/new', element: <StampGenerationPage /> },
              { path: 'collection/new/:id', element: <StampGenerationPage /> },
              { path: 'letters/new', element: <LetterEditorPage /> },
              { path: 'letters/:id', element: <LetterPage /> },
              { path: 'letters/:id/edit', element: <LetterEditorPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '/',
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },
]
