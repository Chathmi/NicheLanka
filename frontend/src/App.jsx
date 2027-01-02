import { Routes, Route } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import AttractionDetailPage from './pages/AttractionDetailPage.jsx'
import AttractionFormPage from './pages/AttractionFormPage.jsx'
import DiscoveryPage from './pages/DiscoveryPage.jsx'
import AdminPage from './pages/admin/AdminPage.jsx'
import ServicesPage from './pages/ServicesPage.jsx'
import ContributionsPage from './pages/ContributionsPage.jsx'
import FavoritesPage from './pages/FavoritesPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import ContactPage from './pages/ContactPage.jsx'

// Other members will add their own routes here too (home, login, reviews...).
// Keep your three attraction routes together so merging is easy.
export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<DiscoveryPage />} />
        <Route path="/attractions" element={<DiscoveryPage />} />
        <Route path="/attractions/new" element={<AttractionFormPage />} />
        <Route path="/attractions/:id/edit" element={<AttractionFormPage />} />
        <Route path="/attractions/:id" element={<AttractionDetailPage />} />
        <Route path="/contributions" element={<ContributionsPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
    </Routes>
  )
}
