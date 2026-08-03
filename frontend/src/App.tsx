import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { FullscreenProvider, useFullscreen } from './contexts/FullscreenContext';
import Dashboard from './pages/Dashboard';
import Overview from './pages/Overview';
import Manage from './pages/Manage';

function NavBar() {
  const { isFullscreen, toggleFullscreen, isOverview, toggleOverview } = useFullscreen();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2 rounded-lg transition-colors ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <nav className={`bg-white border-b ${isOverview ? 'hidden' : ''}`}>
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <div className="text-xl font-bold ml-6">📊 לוח יעדים</div>
        <NavLink to="/" end className={linkClass}>
          דשבורד
        </NavLink>
        <NavLink to="/manage" className={linkClass}>
          ניהול
        </NavLink>

        <div className="mr-auto flex items-center gap-2">
          {/* Overview button */}
          <button
            onClick={toggleOverview}
            className="text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1"
            title="תצוגת מבט על"
          >
            🖥️
            <span className="hidden sm:inline">מבט על</span>
          </button>

          {/* Fullscreen button */}
          <button
            onClick={toggleFullscreen}
            className="text-sm text-gray-500 hover:text-gray-700 border rounded-lg px-3 py-1.5 transition-colors"
            title={isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
          >
            {isFullscreen ? '⤢' : '⛶'}
          </button>
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FullscreenProvider>
          <div dir="rtl" className="min-h-screen bg-gray-50">
            <Toaster position="top-left" reverseOrder={false} />
            <NavBar />
            <main className="max-w-6xl mx-auto px-4 pb-10">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/overview" element={<Overview />} />
                <Route path="/manage" element={<Manage />} />
              </Routes>
            </main>
          </div>
        </FullscreenProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
