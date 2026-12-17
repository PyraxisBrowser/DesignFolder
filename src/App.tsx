import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Hub from './shell/Hub'
import DemoFrame from './shell/DemoFrame'
import NotFound from './shell/NotFound'

const Talus = lazy(() => import('./demos/talus/Talus'))
const Furrow = lazy(() => import('./demos/furrow/Furrow'))
const Lowband = lazy(() => import('./demos/lowband/Lowband'))
const Tove = lazy(() => import('./demos/tove/Tove'))
const Glassroom = lazy(() => import('./demos/glassroom/Glassroom'))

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
      Loading demo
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
          <Route path="/talus/*" element={<DemoFrame id="talus"><Talus /></DemoFrame>} />
          <Route path="/furrow/*" element={<DemoFrame id="furrow"><Furrow /></DemoFrame>} />
          <Route path="/lowband/*" element={<DemoFrame id="lowband"><Lowband /></DemoFrame>} />
          <Route path="/tove/*" element={<DemoFrame id="tove"><Tove /></DemoFrame>} />
          <Route path="/glassroom/*" element={<DemoFrame id="glassroom"><Glassroom /></DemoFrame>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
