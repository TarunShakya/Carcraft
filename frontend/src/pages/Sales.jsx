import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminLayout from '../layouts/AdminLayout';

const STATUS_STYLE = {
  Completed: 'bg-green-100 text-green-700',
  Pending: 'bg-amber-100 text-amber-700',
  Cancelled: 'bg-red-100 text-red-700',
};

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehiclesList, setVehiclesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get('sales/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
      api.get('customers/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
      api.get('vehicles/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
    ]).then(([s, c, v]) => { setSales(s); setCustomers(c); setVehiclesList(v); })
      .finally(() => setLoading(false));
  };

  useEffect(loadAll, []);

  const getCustomerName = (id) => customers.find(c => c.id === id)?.full_name || `Customer #${id}`;
  const getVehicleName = (id) => {
    const v = vehiclesList.find(x => x.id === id);
    return v ? `${v.model_name} ${v.variant || ''}` : '—';
  };

  const completed = sales.filter(s => s.status === 'Completed');
  const totalRevenue = completed.reduce((sum, s) => sum + Number(s.sale_price), 0);
  const countBy = (status) => sales.filter(s => s.status === status).length;

  const filtered = sales.filter(s => {
    const matchSearch = getCustomerName(s.customer).toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const updateSaleStatus = async (sale, newStatus) => {
    try {
      await api.patch(`sales/${sale.id}/`, { status: newStatus });
      setSales(prev => prev.map(s => s.id === sale.id ? { ...s, status: newStatus } : s));
    } catch (err) {
      alert('Failed: ' + JSON.stringify(err.response?.data || 'Check Backend'));
    }
  };

  return (
    <AdminLayout title="Sales" subtitle="Close hui deals aur revenue">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-[#0A1628] text-white rounded-2xl p-4">
          <p className="text-2xl font-bold">₹{totalRevenue.toLocaleString('en-IN')}</p>
          <p className="text-xs opacity-70 mt-1">Total Revenue (Completed sales)</p>
        </div>
        {['Completed', 'Pending', 'Cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(statusFilter === s ? 'All' : s)}
            className={`bg-white border rounded-2xl p-4 text-left transition ${statusFilter === s ? 'border-[#0A1628]' : 'border-[#E8EBF0]'}`}>
            <p className="text-2xl font-bold">{countBy(s)}</p>
            <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLE[s]}`}>{s}</span>
            <p className="text-xs text-[#5B6B82] mt-1">
              {s === 'Completed' ? 'Deal closed ✅' : s === 'Pending' ? 'Payment baaki hai' : 'Deal cancel ❌'}
            </p>
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-6">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search customer..." className="bg-white border border-[#E8EBF0] rounded-xl px-4 py-2.5 text-sm w-56 outline-none" />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-white border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none">
          <option>All</option><option>Completed</option><option>Pending</option><option>Cancelled</option>
        </select>
      </div>

      <div className="bg-white border border-[#E8EBF0] rounded-2xl p-6">
        <h3 className="font-display font-bold text-base">All Sales ({filtered.length})</h3>
        <p className="text-xs text-[#5B6B82] mt-1">Sale yahan direct nahi banti. Flow hai: Lead → Quotation → Accepted → Convert to Sale.</p>
        {loading ? <p className="text-sm text-[#5B6B82] py-8 text-center">Loading...</p>
        : filtered.length === 0 ? <p className="text-sm text-[#5B6B82] py-8 text-center">Abhi koi sale nahi hai. Quotations page se deal close karo.</p>
        : (
          <div className="mt-5 space-y-3">
            {filtered.map(s => (
              <div key={s.id} className="bg-[#F6F7F9] rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="w-10 h-10 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0">{getCustomerName(s.customer)[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{getCustomerName(s.customer)} — {getVehicleName(s.vehicle)}</p>
                    <p className="text-xs text-[#5B6B82]">
                      {s.sale_date} • {s.payment_method} • Salesperson: {s.salesperson_name}
                      {s.quotation ? ` • Quotation #${s.quotation} se bani` : ' • Direct sale'}
                    </p>
                  </div>
                  <p className="font-bold text-base shrink-0">₹{Number(s.sale_price).toLocaleString('en-IN')}</p>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${STATUS_STYLE[s.status]}`}>{s.status}</span>
                </div>
                {s.status === 'Pending' && (
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => updateSaleStatus(s, 'Completed')} className="bg-green-600 text-white px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-green-700 transition">Mark Completed ✅</button>
                    <button onClick={() => { if (window.confirm('Sale cancel karein?')) updateSaleStatus(s, 'Cancelled'); }} className="bg-white border border-red-200 text-red-600 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-red-50 transition">Cancel Sale</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}