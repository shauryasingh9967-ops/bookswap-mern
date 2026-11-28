import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import PageTransition from './components/PageTransition';
import { ProtectedRoute, AdminRoute, GuestRoute } from './components/RouteGuards';
import Home from './pages/Home';
import Browse from './pages/Browse';
import BookDetail from './pages/BookDetail';
import { Login, Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import SellBook from './pages/SellBook';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';

// Layout with navbar + footer. Auth pages render without it (full-screen split layout).
function MainLayout() {
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <Navbar />
      <main id="main"><Outlet /></main>
      <Footer />
    </>
  );
}

export default function App() {
  const location = useLocation();
  const page = (el) => <PageTransition>{el}</PageTransition>;
  return (
    <>
      <Routes location={location}>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={page(<Login />)} />
          <Route path="/register" element={page(<Register />)} />
        </Route>
        <Route element={<MainLayout />}>
          <Route path="/" element={page(<Home />)} />
          <Route path="/browse" element={page(<Browse />)} />
          <Route path="/books/:id" element={page(<BookDetail />)} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={page(<Dashboard />)} />
            <Route path="/sell" element={page(<SellBook />)} />
            <Route path="/books/:id/edit" element={page(<SellBook />)} />
            <Route path="/profile" element={page(<Profile />)} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={page(<Admin />)} />
          </Route>
          <Route path="*" element={page(<NotFound />)} />
        </Route>
      </Routes>
    </>
  );
}
