import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { PortfolioLayout } from './portfolio/PortfolioLayout'

/**
 * The village pulls in three.js — by far the largest dependency — so it
 * loads on demand. Portfolio routes never pay for the WebGL bundle, and
 * the village route gets a sky-matched loading state (same fixed
 * full-bleed box as the canvas → no layout shift, no scrollbar flash).
 */
const VillagePage = lazy(() =>
  import('./village/VillagePage').then((m) => ({ default: m.VillagePage })),
)

function VillageLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #f0b7c7 0%, #f8d5cd 55%, #ffeeda 100%)',
      }}
    >
      <span className="panel-pixel bg-paper/95 px-4 py-3 text-pixel text-sm text-ink">
        Loading village…
      </span>
    </div>
  )
}
import { AboutPage } from './portfolio/pages/AboutPage'
import { ResumePage } from './portfolio/pages/ResumePage'
import { ExperiencePage } from './portfolio/pages/ExperiencePage'
import { EducationPage } from './portfolio/pages/EducationPage'
import { ProjectsPage } from './portfolio/pages/ProjectsPage'
import { ProjectDetailPage } from './portfolio/pages/ProjectDetailPage'
import { SkillsPage } from './portfolio/pages/SkillsPage'
import { AchievementsPage } from './portfolio/pages/AchievementsPage'
import { ContactPage } from './portfolio/pages/ContactPage'
import { NotFoundPage } from './portfolio/pages/NotFoundPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<VillageLoading />}>
              <VillagePage />
            </Suspense>
          }
        />
        <Route element={<PortfolioLayout />}>
          <Route path="/about" element={<AboutPage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/experience" element={<ExperiencePage />} />
          <Route path="/education" element={<EducationPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
