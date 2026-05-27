import { useState, useEffect } from 'react';
import { Download, CheckCircle2, Search, MoreHorizontal, Trash2, Loader2, Plus, X, ExternalLink } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DashboardViewProps } from './types';
import { api } from '../../services/httpClient';

interface InvoiceItem {
  id: string;
  number: string;
  date: string;
  client: string;
  clientAddress?: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  lineItems?: { description: string; quantity: number; unitPrice: number }[];
  ivaRate?: number;
}

interface Patient {
  id: string;
  name: string;
}

const formatCurrency = (val: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(val);

export default function BillingView({ isDarkMode }: DashboardViewProps) {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [stats, setStats] = useState({ monthlyRevenue: 0, pendingCount: 0, paidCount: 0 });
  const [loading, setLoading] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [formData, setFormData] = useState({ patientId: '', amount: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [stripeInvoices, setStripeInvoices] = useState<any[]>([]);
  const [stripeLoading, setStripeLoading] = useState(true);

  const fetchInvoices = async () => {
    try {
      const [invData, statsData] = await Promise.all([
        api.get<any>('/api/invoices'),
        api.get<any>('/api/invoices/stats'),
      ]);
      setInvoices(invData);
      setStats(statsData);
    } catch (err) {
      setErrorMessage('Error al cargar facturas');
      console.error('Error al cargar facturas', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvoices(); }, []);

  useEffect(() => {
    api.get<{ data: any[] }>('/api/billing/invoices')
      .then((res) => setStripeInvoices(res.data))
      .catch(() => {})
      .finally(() => setStripeLoading(false));
  }, []);

  const fetchPatients = async () => {
    try {
      const data = await api.get<any>('/api/patients');
      setPatients(data);
    } catch (err) {
      setErrorMessage('Error al cargar pacientes');
      console.error('Error al cargar pacientes', err);
    }
  };

  const handleExport = async () => {
    const data = await api.get<any>('/api/invoices');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'facturas-nexora.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateInvoice = async () => {
    if (!formData.patientId || !formData.amount) return;
    setSubmitting(true);
    try {
      const amountInCents = Math.round(parseFloat(formData.amount) * 100);
      await api.post('/api/invoices', {
        patientId: formData.patientId,
        amount: amountInCents,
        description: formData.description,
      });
      setShowModal(false);
      setFormData({ patientId: '', amount: '', description: '' });
      fetchInvoices();
    } catch (err) {
      setErrorMessage('Error al crear factura');
      console.error('Error al crear factura', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadInvoicePDF = (inv: InvoiceItem) => {
    const clinicName = localStorage.getItem('clinic-name') || 'Tu Clínica';
    const baseAmount = inv.amount;
    const ivaRate = inv.ivaRate ?? 0.21;
    const ivaAmount = baseAmount * ivaRate;
    const total = baseAmount + ivaAmount;
    const lineItems = inv.lineItems?.length
      ? inv.lineItems
      : [{ description: inv.description || 'Servicio profesional', quantity: 1, unitPrice: baseAmount }];

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(84, 105, 212);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255);
    doc.setFontSize(20);
    doc.text('FACTURA', 14, 18);
    doc.setFontSize(10);
    doc.text(clinicName, 14, 28);
    doc.setTextColor(0);

    doc.setFontSize(10);
    doc.setTextColor(100);
    const metaY = 50;
    doc.text(`Nº Factura: ${inv.number}`, 14, metaY);
    doc.text(`Fecha: ${inv.date}`, 14, metaY + 6);
    doc.setTextColor(0);

    const patientInfoY = metaY + 18;
    doc.setFontSize(11);
    doc.text('Cliente', 14, patientInfoY);
    doc.setFontSize(10);
    doc.setTextColor(60);
    doc.text(inv.client, 14, patientInfoY + 6);
    if (inv.clientAddress) {
      doc.text(inv.clientAddress, 14, patientInfoY + 12);
    }
    doc.setTextColor(0);

    const tableBody = lineItems.map((item) => [
      item.description,
      String(item.quantity),
      formatCurrency(item.unitPrice),
      formatCurrency(item.quantity * item.unitPrice),
    ]);

    autoTable(doc, {
      startY: patientInfoY + (inv.clientAddress ? 22 : 14),
      head: [['Descripción', 'Cantidad', 'Precio Unit.', 'Total']],
      body: tableBody,
      theme: 'grid',
      headStyles: { fillColor: [84, 105, 212], textColor: 255, fontStyle: 'bold' },
      footStyles: { fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 40, halign: 'right' },
        3: { cellWidth: 40, halign: 'right' },
      },
    });

    const finalY = (doc as any).lastAutoTable.finalY || patientInfoY + 30;

    const taxY = finalY + 10;
    doc.setFontSize(10);
    doc.text(`Base imponible:`, pageWidth - 94, taxY, { align: 'right' });
    doc.text(formatCurrency(baseAmount), pageWidth - 14, taxY, { align: 'right' });
    doc.text(`IVA (${Math.round(ivaRate * 100)}%):`, pageWidth - 94, taxY + 6, { align: 'right' });
    doc.text(formatCurrency(ivaAmount), pageWidth - 14, taxY + 6, { align: 'right' });

    doc.setDrawColor(200);
    doc.line(pageWidth - 94, taxY + 10, pageWidth - 14, taxY + 10);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Total:', pageWidth - 94, taxY + 18, { align: 'right' });
    doc.text(formatCurrency(total), pageWidth - 14, taxY + 18, { align: 'right' });

    doc.save(`factura_${inv.number.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.put(`/api/invoices/${id}/status`, { status });
      fetchInvoices();
    } catch {}
  };

  const filteredInvoices = invoices.filter(inv =>
    inv.client?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 animate-spin text-[#5469d4]" />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 mt-8 transition-colors">
      {errorMessage && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm font-medium ${isDarkMode ? 'bg-red-900/30 text-red-400 border border-red-800' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {errorMessage}
          <button onClick={() => setErrorMessage('')} className="ml-2 font-bold">&times;</button>
        </div>
      )}
      <div className="flex items-center justify-between mb-8">
        <h1 className={`text-[24px] font-bold tracking-tight transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Facturación</h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowModal(true); fetchPatients(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 border rounded-[4px] font-bold text-[13px] transition-colors shadow-sm bg-[#5469d4] border-[#5469d4] text-white hover:bg-[#4055c8]"
          >
            <Plus className="w-4 h-4" /> Crear Factura
          </button>
          <button
            onClick={handleExport}
            className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-[4px] font-bold text-[13px] transition-colors shadow-sm ${isDarkMode ? 'bg-[#1e293b] border-[#334155] text-white hover:bg-[#334155]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] hover:bg-[#f6f9fc]'}`}
          >
            <Download className={`w-4 h-4 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`} /> Exportar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className={`border rounded-[8px] p-5 shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <div className={`text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Ingresos (Mes)</div>
          <div className={`text-[28px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{formatCurrency(stats.monthlyRevenue)}</div>
        </div>
        <div className={`border rounded-[8px] p-5 shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <div className={`text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Pagadas</div>
          <div className={`text-[28px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats.paidCount}</div>
        </div>
        <div className={`border rounded-[8px] p-5 shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <div className={`text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Pendientes</div>
          <div className={`text-[28px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats.pendingCount}</div>
        </div>
      </div>

      <div className={`border rounded-[8px] overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
        <div className={`flex items-center gap-3 px-4 py-3 border-b relative text-[13px] font-medium transition-colors focus-within:border-[#5469d4] focus-within:ring-1 focus-within:ring-[#5469d4] ${isDarkMode ? 'bg-[#0f172a] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <Search className="w-4 h-4 text-[#8792a2]" />
          <input
            type="text"
            placeholder="Buscar por cliente, nº factura..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`bg-transparent border-none outline-none w-full placeholder:text-[#8792a2] transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}
          />
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b transition-colors ${isDarkMode ? 'border-[#334155] bg-[#0f172a]' : 'border-[#e3e8ee] bg-white'}`}>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Fecha / Factura</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Cliente</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider text-right ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Importe</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className={`divide-y transition-colors ${isDarkMode ? 'divide-[#334155]' : 'divide-[#e3e8ee]'}`}>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <h3 className={`text-[14px] font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>No hay facturas todavía</h3>
                      <p className={`text-[13px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Las facturas aparecerán aquí cuando generes cobros.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className={`transition-colors cursor-pointer group ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}>
                    <td className="px-4 py-3">
                      <span className={`text-[13px] font-medium transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{inv.date}</span>
                      <div className={`text-[12px] mt-0.5 uppercase tracking-wide font-mono transition-colors ${isDarkMode ? 'text-gray-500' : 'text-[#4f566b]'}`}>{inv.number}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[13px] font-medium transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{inv.client}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-[13px] font-bold transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{formatCurrency(inv.amount)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[11px] font-bold transition-colors ${
                        inv.status === 'PAID'
                          ? (isDarkMode ? 'bg-green-900/40 text-green-400' : 'bg-[#e8f5e9] text-[#1b5e20]')
                          : inv.status === 'CANCELLED'
                          ? (isDarkMode ? 'bg-red-900/40 text-red-400' : 'bg-[#ffebee] text-[#c62828]')
                          : (isDarkMode ? 'bg-orange-900/40 text-orange-400' : 'bg-[#fff3e0] text-[#e65100]')
                      }`}>
                        {inv.status === 'PAID' ? <CheckCircle2 className="w-3 h-3" /> : null}
                        {inv.status === 'PAID' ? 'Pagado' : inv.status === 'CANCELLED' ? 'Anulada' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right relative">
                      <div className="relative action-menu-container flex justify-end">
                        <button
                          onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === inv.id ? null : inv.id); }}
                          className={`p-1.5 rounded-[4px] opacity-0 group-hover:opacity-100 transition-all ${isDarkMode ? 'text-[#8792a2] hover:text-white hover:bg-[#334155]' : 'text-[#8792a2] hover:text-[#1a1f36] hover:bg-[#e3e8ee]'}`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {activeDropdown === inv.id && (
                          <div className={`absolute right-8 top-0 w-44 border rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                            <button
                              onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleDownloadInvoicePDF(inv); }}
                              className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors ${isDarkMode ? 'text-gray-300 hover:text-white hover:bg-[#334155]' : 'text-[#4f566b] hover:text-[#1a1f36] hover:bg-[#f6f9fc]'}`}
                            >
                              <Download className="w-3.5 h-3.5" /> Descargar PDF
                            </button>
                            {inv.status === 'PENDING' && (
                              <button
                                onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleStatusChange(inv.id, 'PAID'); }}
                                className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors ${isDarkMode ? 'text-green-400 hover:bg-[#334155]' : 'text-[#1b5e20] hover:bg-[#f6f9fc]'}`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Marcar Pagada
                              </button>
                            )}
                            {inv.status !== 'CANCELLED' && (
                              <button
                                onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleStatusChange(inv.id, 'CANCELLED'); }}
                                className={`w-full text-left px-3 py-1.5 text-[13px] text-[#e53935] flex items-center gap-2 transition-colors ${isDarkMode ? 'hover:bg-red-900/20' : 'hover:bg-[#ffebee]'}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Anular factura
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={`px-4 py-3 border-t transition-colors text-[12px] ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-gray-500' : 'bg-[#f6f9fc] border-[#e3e8ee] text-[#4f566b]'}`}>
          <span>Mostrando {filteredInvoices.length} facturas</span>
        </div>
      </div>

      {/* Historial de Facturas Stripe */}
      <h2 className={`text-[20px] font-bold mt-12 mb-4 transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
        Historial de Facturas Stripe
      </h2>
      <div className={`border rounded-[8px] overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
        {stripeLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-[#5469d4]" />
          </div>
        ) : stripeInvoices.length === 0 ? (
          <div className="flex flex-col items-center py-16">
            <h3 className={`text-[14px] font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Sin facturas de Stripe</h3>
            <p className={`text-[13px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
              Las facturas de tu suscripción aparecerán aquí cuando tengas pagos recurrentes.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b transition-colors ${isDarkMode ? 'border-[#334155] bg-[#0f172a]' : 'border-[#e3e8ee] bg-white'}`}>
                  <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Fecha</th>
                  <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider text-right ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Importe</th>
                  <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className={`divide-y transition-colors ${isDarkMode ? 'divide-[#334155]' : 'divide-[#e3e8ee]'}`}>
                {stripeInvoices.map((inv: any) => (
                  <tr key={inv.id} className={`transition-colors ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}>
                    <td className="px-4 py-3">
                      <span className={`text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                        {new Date(inv.issuedDate).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-[13px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                        {formatCurrency(inv.amount)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[11px] font-bold transition-colors ${
                        inv.status === 'paid' || inv.status === 'PAID'
                          ? (isDarkMode ? 'bg-green-900/40 text-green-400' : 'bg-[#e8f5e9] text-[#1b5e20]')
                          : inv.status === 'void' || inv.status === 'uncollectible' || inv.status === 'CANCELLED'
                          ? (isDarkMode ? 'bg-red-900/40 text-red-400' : 'bg-[#ffebee] text-[#c62828]')
                          : (isDarkMode ? 'bg-orange-900/40 text-orange-400' : 'bg-[#fff3e0] text-[#e65100]')
                      }`}>
                        {inv.status === 'paid' || inv.status === 'PAID' ? <CheckCircle2 className="w-3 h-3" /> : null}
                        {inv.status === 'paid' || inv.status === 'PAID' ? 'Pagado' : inv.status === 'void' || inv.status === 'uncollectible' || inv.status === 'CANCELLED' ? 'Anulada' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.stripeInvoiceId && (
                        <a
                          href={`https://dashboard.stripe.com/invoices/${inv.stripeInvoiceId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#5469d4] hover:text-[#4055c8] text-[13px] font-medium transition-colors"
                        >
                          Ver en Stripe <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowModal(false)}>
          <div
            className={`w-full max-w-md mx-4 rounded-[8px] shadow-xl p-6 transition-colors ${isDarkMode ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className={`text-[16px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Nueva Factura</h2>
              <button onClick={() => setShowModal(false)} className={`p-1 rounded-[4px] ${isDarkMode ? 'text-gray-400 hover:text-white hover:bg-[#334155]' : 'text-[#4f566b] hover:text-[#1a1f36] hover:bg-[#f6f9fc]'}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={`block text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>Paciente</label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className={`w-full border rounded-[4px] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#5469d4] transition-colors ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white' : 'bg-white border-[#e3e8ee] text-[#1a1f36]'}`}
                >
                  <option value="">Seleccionar paciente</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>Importe (EUR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                  className={`w-full border rounded-[4px] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#5469d4] transition-colors ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white' : 'bg-white border-[#e3e8ee] text-[#1a1f36]'}`}
                />
              </div>
              <div>
                <label className={`block text-[13px] font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>Descripción</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className={`w-full border rounded-[4px] px-3 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#5469d4] transition-colors ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white' : 'bg-white border-[#e3e8ee] text-[#1a1f36]'}`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className={`px-4 py-2 border rounded-[4px] text-[13px] font-bold transition-colors ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-gray-300 hover:bg-[#334155]' : 'bg-white border-[#e3e8ee] text-[#4f566b] hover:bg-[#f6f9fc]'}`}
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateInvoice}
                disabled={submitting || !formData.patientId || !formData.amount}
                className="px-4 py-2 bg-[#5469d4] border border-[#5469d4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#4055c8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Creando...' : 'Crear Factura'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
