import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Vehicles from './pages/Vehicles';
import Leads from './pages/Leads';
import Quotations from './pages/Quotations';
import Sales from './pages/Sales';
import Shop from './pages/Shop';
import Service from './pages/Service';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/quotations" element={<Quotations />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/orders" element={<Shop />} />
        <Route path="/shipments" element={<Shop />} />
        <Route path="/reviews" element={<Shop />} />
        <Route path="/service" element={<Service />} />
        <Route path="/technicians" element={<Service />} />
        <Route path="/service-history" element={<Service />} />
        <Route path="/notifications" element={<Service />} />
      </Routes>
    </BrowserRouter>
  );
}