import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { BottomNav, Sidebar } from './components/Navbar'
import { ToastProvider } from './components/Toast'
import { AdminProvider } from './components/Admin'
import Dashboard from './pages/Dashboard'
import Players from './pages/Players'
import NewMatch from './pages/NewMatch'
import LiveScoring from './pages/LiveScoring'
import MatchDetail from './pages/MatchDetail'
import History from './pages/History'
import Stats from './pages/Stats'
import Matchups from './pages/Matchups'
import Settings from './pages/Settings'
import NewTournament from './pages/NewTournament'
import NewTournamentMatch from './pages/NewTournamentMatch'
import TournamentDetail from './pages/TournamentDetail'

export default function App() {
  return (
    <ToastProvider>
      <AdminProvider>
        <div className="md:flex min-h-screen">
          <Sidebar />
          <main className="flex-1 min-w-0">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/players" element={<Players />} />
              <Route path="/match/new" element={<NewMatch />} />
              <Route path="/match/:id/live" element={<LiveScoring />} />
              <Route path="/match/:id" element={<MatchDetail />} />
              {/* Tournaments live under History (see its "Tournaments" tab)
                  rather than as a 7th nav item — the bottom nav is already
                  full at six on mobile. */}
              <Route path="/tournament/new" element={<NewTournament />} />
              <Route path="/tournament/match/new" element={<NewTournamentMatch />} />
              <Route path="/tournament/:tid/match/new" element={<NewTournamentMatch />} />
              <Route path="/tournament/:id" element={<TournamentDetail />} />
              <Route path="/history" element={<History />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/matchups" element={<Matchups />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </main>
          <BottomNav />
        </div>
      </AdminProvider>
    </ToastProvider>
  )
}
