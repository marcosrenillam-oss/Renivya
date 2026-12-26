import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { isViewTransitionActive } from '@/lib/storyTransition'
import TopBar from '@/components/shell/TopBar'
import Aurora from '@/components/premium/Aurora'
import MenuDrawer from '@/components/shell/MenuDrawer'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppProvider } from '@/lib/AppContext'
import { useSnapshotSync } from '@/hooks/useSnapshotSync'
import { useAutoUpdate } from '@/hooks/useAutoUpdate'
import UpdatePill from '@/components/shell/UpdatePill'
import TabBar from '@/components/shell/TabBar'
import { useEdgeSwipeBack } from '@/hooks/useEdgeSwipeBack'
import ListenPlayer from '@/components/reading/ListenPlayer'
import { useNarrator } from '@/lib/narrator'
import { cn } from '@/lib/utils'

/** Pantalla limpia: barra superior mínima + menú lateral. Sin barra inferior ni barra de estado. */
export default function AppShell() {
  const location = useLocation()
  const [menu, setMenu] = useState(false)
  const close = useCallback(() => setMenu(false), [])
  const sync = useSnapshotSync()
  const updatingApp = useAutoUpdate()
  useEffect(() => setMenu(false), [location.pathname])
  const pageRef = useRef(null)
  useEdgeSwipeBack(pageRef, location.pathname !== '/' && !menu)
  const listening = useNarrator().status !== 'idle'
  // En el ordenador, las páginas de noticias usan todo el ancho; las de texto se quedan en una columna cómoda.
  const wide = ['/', '/top-stories', '/world'].includes(location.pathname) || location.pathname.startsWith('/story/')

  return (
    <AppProvider>
      <TooltipProvider>
        <div className="min-h-screen-dvh relative isolate">
          <Aurora />
          <TopBar onMenu={() => setMenu(true)} />
          <div ref={pageRef}>
          <motion.main
              key={location.pathname}
              initial={isViewTransitionActive() ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={cn('mx-auto max-w-3xl pt-2 lg:pt-14', wide && 'lg:max-w-6xl', listening ? 'pb-[calc(10rem+env(safe-area-inset-bottom))]' : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]')}
            >
              <Outlet />
            </motion.main>
          </div>
          <ListenPlayer />
          <TabBar />
          <MenuDrawer open={menu} onClose={close} />
          <UpdatePill state={updatingApp ? 'app' : sync} />
        </div>
      </TooltipProvider>
    </AppProvider>
  )
}
