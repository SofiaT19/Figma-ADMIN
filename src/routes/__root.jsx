import {
  createRootRoute,
  HeadContent,
  Outlet,
  useRouterState,
} from '@tanstack/react-router'

export const Route = createRootRoute({
  component: Layout,
  head: () => ({ meta: [{ title: 'Fotoworkshopen' }] }),
  notFoundComponent: () => <h1>Sidan finns inte</h1>,
})

function Layout() {
  const isAdminPage = useRouterState({
    select: (state) => state.location.pathname === '/admin',
  })

  return (
    <div className={`site${isAdminPage ? ' site--admin' : ''}`}>
      <HeadContent />
      <Outlet />
    </div>
  )
}
