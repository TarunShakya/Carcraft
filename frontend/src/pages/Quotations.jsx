import { useEffect, useState } from 'react';
import api from '../api/axios';
import AdminLayout from '../layouts/AdminLayout';

const STATUS_STYLE = {
  Draft: 'bg-gray-100 text-gray-600',
  Sent: 'bg-blue-100 text-blue-700',
  Accepted: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

export default function Quotations() {
  const [quotations, setQuotations] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehiclesList, setVehiclesList] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState(null);
  const [saleForm, setSaleForm] = useState({
    salesperson_name: '', sale_date: '', sale_price: '',
    payment_method: 'Cash', status: 'Completed',
  });

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get('quotations/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
      api.get('customers/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
      api.get('vehicles/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
      api.get('sales/').then(r => Array.isArray(r.data) ? r.data : r.data.results || []).catch(() => []),
    ]).then(([q, c, v, s]) => {
      setQuotations(q); setCustomers(c); setVehiclesList(v); setSales(s);
    }).finally(() => setLoading(false));
  };

  useEffect(loadAll, []);

  const getCustomerName = (id) => customers.find(c => c.id === id)?.full_name || `Customer #${id}`;
  const getVehicleName = (id) => {
    const v = vehiclesList.find(x => x.id === id);
    return v ? `${v.model_name} ${v.variant || ''}` : '—';
  };
  const finalPrice = (q) => Number(q.quoted_price) - Number(q.discount || 0);
  const isConverted = (q) => sales.some(s => s.quotation === q.id);
  const countBy = (status) => quotations.filter(q => q.status === status).length;

  const filtered = quotations.filter(q => statusFilter === 'All' || q.status === statusFilter);

  const updateQuoteStatus = async (quote, newStatus) => {
    try {
      await api.patch(`quotations/${quote.id}/`, { status: newStatus });
      setQuotations(prev => prev.map(q => q.id === quote.id ? { ...q, status: newStatus } : q));
    } catch (err) {
      alert('Failed: ' + JSON.stringify(err.response?.data || 'Check Backend'));
    }
  };

  const openSale = (quote) => {
    setSelectedQuote(quote);
    setSaleForm({
      salesperson_name: '',
      sale_date: new Date().toISOString().split('T')[0],
      sale_price: finalPrice(quote),
      payment_method: 'Cash',
      status: 'Completed',
    });
    setShowSaleModal(true);
  };

  const handleSale = async (e) => {
    e.preventDefault();
    if (!saleForm.salesperson_name) { alert('Salesperson ka naam zaroori hai'); return; }
    try {
      // 1. Sale banao
      await api.post('sales/', {
        vehicle: selectedQuote.vehicle,
        customer: selectedQuote.customer,
        quotation: selectedQuote.id,
        salesperson_name: saleForm.salesperson_name,
        sale_date: saleForm.sale_date,
        sale_price: Number(saleForm.sale_price),
        payment_method: saleForm.payment_method,
        status: saleForm.status,
      });
      // 2. Quotation Accepted mark karo
      await api.patch(`quotations/${selectedQuote.id}/`, { status: 'Accepted' });
      // 3. Lead ko Converted karo - DEAL CLOSED
      if (selectedQuote.lead) {
        await api.patch(`leads/${selectedQuote.lead}/`, { status: 'Converted' });
      }
      // 4. Vehicle ka stock 1 kam karo
      const vehicle = vehiclesList.find(v => v.id === selectedQuote.vehicle);
      if (vehicle && vehicle.stock_quantity > 0 && saleForm.status === 'Completed') {
        await api.patch(`vehicles/${vehicle.id}/`, { stock_quantity: vehicle.stock_quantity - 1 });
      }
      alert('✅ Deal Closed! Sale ban gayi, Lead Converted ho gaya.');
      setShowSaleModal(false);
      loadAll();
    } catch (err) {
      console.log(err.response?.data);
      alert('Failed: ' + JSON.stringify(err.response?.data || 'Check Backend'));
    }
  };

  return (
    <AdminLayout title="Quotations" subtitle="Price bheja, ab customer ka jawab">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {['Draft', 'Sent', 'Accepted', 'Rejected'].map(s => (
          <button key={s} onClick={() => setStatusFilter(statusFilter === s ? 'All' : s)}
            className={`bg-white border rounded-2xl p-4 text-left transition ${statusFilter === s ? 'border-[#0A1628]' : 'border-[#E8EBF0]'}`}>
            <p className="text-2xl font-bold">{countBy(s)}</p>
            <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLE[s]}`}>{s}</span>
            <p className="text-xs text-[#5B6B82] mt-1">
              {s === 'Draft' ? 'Abhi bheja nahi' : s === 'Sent' ? 'Jawab ka wait' : s === 'Accepted' ? 'Sale ban sakti hai' : 'Customer ne mana kiya'}
            </p>
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E8EBF0] rounded-2xl p-6">
        <h3 className="font-display font-bold text-base">All Quotations ({filtered.length})</h3>
        <p className="text-xs text-[#5B6B82] mt-1">Nayi quotation Leads page se banti hai — lead par "Create Quotation" dabao.</p>
        {loading ? <p className="text-sm text-[#5B6B82] py-8 text-center">Loading...</p>
        : filtered.length === 0 ? <p className="text-sm text-[#5B6B82] py-8 text-center">Koi quotation nahi hai. Pehle Leads page se banao.</p>
        : (
          <div className="mt-5 space-y-3">
            {filtered.map(q => (
              <div key={q.id} className="bg-[#F6F7F9] rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="w-10 h-10 bg-[#0A1628] text-white rounded-full flex items-center justify-center font-bold text-sm shrink-0">{getCustomerName(q.customer)[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{getCustomerName(q.customer)} — {getVehicleName(q.vehicle)}</p>
                    <p className="text-xs text-[#5B6B82]">
                      Quoted ₹{Number(q.quoted_price).toLocaleString('en-IN')}
                      {Number(q.discount) > 0 && <> − Discount ₹{Number(q.discount).toLocaleString('en-IN')}</>}
                      {' '}= <span className="font-bold text-black">₹{finalPrice(q).toLocaleString('en-IN')}</span>
                      {' '}• Valid till {q.valid_until}
                    </p>
                    {isConverted(q) && <p className="text-xs font-semibold text-green-600 mt-1">✅ Is quotation se Sale ban chuki hai — Deal Closed</p>}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${STATUS_STYLE[q.status]}`}>{q.status}</span>
                </div>

                {!isConverted(q) && q.status !== 'Rejected' && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {q.status === 'Draft' && (
                      <button onClick={() => updateQuoteStatus(q, 'Sent')} className="bg-white border border-[#E8EBF0] px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-blue-100 transition">Mark Sent</button>
                    )}
                    {q.status === 'Sent' && (
                      <>
                        <button onClick={() => updateQuoteStatus(q, 'Accepted')} className="bg-white border border-green-200 text-green-700 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-green-50 transition">Customer Accepted ✓</button>
                        <button onClick={() => updateQuoteStatus(q, 'Rejected')} className="bg-white border border-red-200 text-red-600 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-red-50 transition">Customer Rejected ✕</button>
                      </>
                    )}
                    {q.status === 'Accepted' && (
                      <button onClick={() => openSale(q)} className="bg-green-600 text-white px-4 py-1.5 rounded-xl text-xs font-semibold hover:bg-green-700 transition">Convert to Sale → Deal Close Karo</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CONVERT TO SALE MODAL */}
      {showSaleModal && selectedQuote && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSale} className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-bold text-lg">Convert to Sale</h3>
              <button type="button" onClick={() => setShowSaleModal(false)} className="w-8 h-8 rounded-lg bg-[#F6F7F9]">✕</button>
            </div>
            <p className="text-xs text-[#5B6B82] mt-2">Customer: <span className="font-semibold text-black">{getCustomerName(selectedQuote.customer)}</span></p>
            <p className="text-xs text-[#5B6B82]">Vehicle: <span className="font-semibold text-black">{getVehicleName(selectedQuote.vehicle)}</span></p>

            <label className="block text-xs font-medium mt-4">Salesperson Name *</label>
            <input value={saleForm.salesperson_name} onChange={e => setSaleForm({ ...saleForm, salesperson_name: e.target.value })} placeholder="e.g. Tarun Shakya" className="w-full mt-1 border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none" />

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div><label className="text-xs font-medium">Sale Price (₹) *</label>
                <input type="number" value={saleForm.sale_price} onChange={e => setSaleForm({ ...saleForm, sale_price: e.target.value })} className="w-full mt-1 border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
              <div><label className="text-xs font-medium">Sale Date *</label>
                <input type="date" value={saleForm.sale_date} onChange={e => setSaleForm({ ...saleForm, sale_date: e.target.value })} className="w-full mt-1 border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none" /></div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div><label className="text-xs font-medium">Payment Method</label>
                <select value={saleForm.payment_method} onChange={e => setSaleForm({ ...saleForm, payment_method: e.target.value })} className="w-full mt-1 border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none">
                  <option>Cash</option><option>Loan</option><option>EMI</option><option>UPI</option><option>Card</option>
                </select></div>
              <div><label className="text-xs font-medium">Sale Status</label>
                <select value={saleForm.status} onChange={e => setSaleForm({ ...saleForm, status: e.target.value })} className="w-full mt-1 border border-[#E8EBF0] rounded-xl px-3 py-2.5 text-sm outline-none">
                  <option>Completed</option><option>Pending</option>
                </select></div>
            </div>

            <div className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 mt-4 text-xs text-green-700">
              Save karte hi: Sale banegi, Lead <b>Converted ✅</b> hoga, vehicle ka stock 1 kam hoga.
            </div>
            <button type="submit" className="w-full mt-5 bg-green-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-700 transition">Close Deal ✅</button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}