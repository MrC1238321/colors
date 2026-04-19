import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingView  from './views/LandingView'
import HostView     from './views/HostView'
import JoinView     from './views/JoinView'
import PlayerView   from './views/PlayerView'
import DisplayView  from './views/DisplayView'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"                   element={<LandingView />}  />
        <Route path="/host/:sessionId"    element={<HostView />}     />
        <Route path="/join/:sessionId"    element={<JoinView />}     />
        <Route path="/play/:sessionId"    element={<PlayerView />}   />
        <Route path="/display/:sessionId" element={<DisplayView />}  />
      </Routes>
    </BrowserRouter>
  )
}
