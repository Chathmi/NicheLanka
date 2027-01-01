import { Routes, Route } from 'react-router-dom'
import AttractionDetailPage from './pages/AttractionDetailPage.jsx'
import AttractionFormPage from './pages/AttractionFormPage.jsx'
import AttractionsPreviewPage from './pages/AttractionsPreviewPage.jsx'
import AdminPage from './pages/admin/AdminPage.jsx'

// Other members will add their own routes here too (home, login, reviews...).
// Keep your three attraction routes together so merging is easy.
export default function App() {
  return (
    <Routes>
      <Route path="/attractions-preview" element={<AttractionsPreviewPage />} />
      <Route path="/attractions/new" element={<AttractionFormPage />} />
      <Route path="/attractions/:id/edit" element={<AttractionFormPage />} />
      <Route path="/attractions/:id" element={<AttractionDetailPage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  )
}
