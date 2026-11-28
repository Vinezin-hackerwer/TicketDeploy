import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import MyTickets from './pages/MyTickets';
import NewTickets from './pages/NewTickets';
import TicketCreate from './pages/TicketCreate';
import TicketDetail from './pages/TicketDetail';
import Reports from './pages/Reports';
import UsersManagement from './pages/UsersManagement';

export default function App() {\n  return (\n    <AuthProvider>\n      <BrowserRouter>\n        <Routes>\n          {/* Public Route */}\n          <Route path="/login" element={<Login />} />\n\n          {/* Mandatory First-Access Password Change (No sidebar layout) */}\n          <Route path="/change-password" element={<ChangePassword />} />\n\n          {/* Protected Routes with Sidebar & Topbar Layout */}\n          <Route element={<ProtectedRoute />}>\n            <Route element={<Layout />}>\n              <Route path="/" element={<Navigate to="/tickets" replace />} />\n              <Route path="/tickets" element={<MyTickets />} />\n              <Route path="/tickets/create" element={<TicketCreate />} />\n              <Route path="/tickets/:id" element={<TicketDetail />} />\n\n              {/* Technician and Admin Only */}\n              <Route element={<ProtectedRoute allowedRoles={['admin', 'tecnico']} />}>\n                <Route path="/tickets/new-queue" element={<NewTickets />} />\n              </Route>\n\n              {/* Admin Only */}\n              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>\n                <Route path="/reports" element={<Reports />} />\n                <Route path="/users" element={<UsersManagement />} />\n              </Route>\n            </Route>\n          </Route>\n\n          {/* Fallback */}\n          <Route path="*" element={<Navigate to="/tickets" replace />} />\n        </Routes>\n      </BrowserRouter>\n    </AuthProvider>\n  );\n}
