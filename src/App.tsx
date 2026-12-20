import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import DemoFrame from './shell/DemoFrame'
import { DEMOS } from './shell/demos'
import NotFound from './shell/NotFound'

const Hub = lazy(() => import('./shell/Hub'))

const PAGES: Record<string, LazyExoticComponent<ComponentType>> = {
  talus: lazy(() => import('./demos/talus/Talus')),
  noonmark: lazy(() => import('./demos/noonmark/Noonmark')),
  dunnock: lazy(() => import('./demos/dunnock/Dunnock')),
  furrow: lazy(() => import('./demos/furrow/Furrow')),
  moth: lazy(() => import('./demos/moth/Moth')),
  fenn: lazy(() => import('./demos/fenn/Fenn')),
  vale: lazy(() => import('./demos/vale/Vale')),
  tove: lazy(() => import('./demos/tove/Tove')),
  glassroom: lazy(() => import('./demos/glassroom/Glassroom')),
  slipway: lazy(() => import('./demos/slipway/Slipway')),
  ballast: lazy(() => import('./demos/ballast/Ballast')),
  weirlane: lazy(() => import('./demos/weirlane/WeirLane')),
  lowband: lazy(() => import('./demos/lowband/Lowband')),
}

function ScrollReset() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function Loading() {
  return (
    <div className="sr-loading" role="status">
      Loading
    </div>
  )
}

export default function App() {
  return (
    <>
      <ScrollReset />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Hub />} />
          {DEMOS.map(({ id, path }) => {
            const Page = PAGES[id]
            return <Route key={id} path={`${path}/*`} element={<DemoFrame id={id}><Page /></DemoFrame>} />
          })}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
