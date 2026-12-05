import React, { useCallback, useEffect, useState } from 'react';
import {
    FileText,
    Search,
    LayoutGrid,
    List,
    Eye,
    Edit3,
    Trash2,
    X,
    Check,
    Loader2,
    Upload,
    History
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import AdminSidebar from '../components/AdminSidebar';

const FALLBACK_PLANS = [
    { slug: 'free', name: 'Free' },
    { slug: 'basic', name: 'Basic' },
    { slug: 'silver', name: 'Silver' },
    { slug: 'golden', name: 'Golden' }
];

export default function BusinessesPage({ initialSelectedBusiness = null, onClearInitialBusiness }) {
    const [businesses, setBusinesses] = useState([]);
    const [plans, setPlans] = useState(FALLBACK_PLANS);
    const [loadingPlans, setLoadingPlans] = useState(false);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [viewMode, setViewMode] = useState('row');
    const [selectedBusiness, setSelectedBusiness] = useState(initialSelectedBusiness);
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [changePlanModalBusiness, setChangePlanModalBusiness] = useState(null);
    const [modalPlanType, setModalPlanType] = useState('basic');
    const [modalPaymentSlip, setModalPaymentSlip] = useState(null);
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();


    useEffect(() => {
        if (initialSelectedBusiness) {
            setSelectedBusiness(initialSelectedBusiness);
        }
    }, [initialSelectedBusiness]);

    const fetchPlans = useCallback(async () => {
        try {
            setLoadingPlans(true);
            const res = await API.get('/admin/plans');
            const rawList = Array.isArray(res.data?.plans)
                ? res.data.plans
                : Array.isArray(res.data?.data)
                ? res.data.data
                : Array.isArray(res.data)
                ? res.data
                : [];
            if (rawList.length > 0) {
                const normalized = rawList
                    .map((p) => {
                        const slug = String(p.slug || p.planType || p.id || p.name || '')
                            .toLowerCase()
                            .trim();
                        if (!slug) return null;
                        return {
                            slug,
                            name: p.name || p.label || slug.toUpperCase(),
                            price: p.priceMonthly
                        };
                    })
                    .filter(Boolean);

                if (normalized.length > 0) {
                    setPlans(normalized);
                }
            }
        } catch (_) {
            // Keep FALLBACK_PLANS if endpoint is unavailable
        } finally {
            setLoadingPlans(false);
        }
    }, []);

    useEffect(() => {
        fetchPlans();
    }, [fetchPlans]);

    const fetchBusinesses = useCallback(async () => {
        try {
            setLoading(true);
            const bizRes = await API.get(`/admin/businesses?page=${page}&limit=6&search=${encodeURIComponent(search)}`);
            if (bizRes.data.success) {
                setBusinesses(bizRes.data.businesses || []);
                setTotalPages(bizRes.data.totalPages || 1);
            }
        } catch (_) {
            toast.error('Failed to load businesses.');
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    useEffect(() => {
        fetchBusinesses();
    }, [fetchBusinesses]);

    const closeProfileModal = () => {
        setSelectedBusiness(null);
        onClearInitialBusiness?.();
    };

    const handleAction = async (userId, actionType, planType = null) => {
        try {
            const payload = { actionType };
            if (planType) payload.planType = planType;
            const res = await API.put(`/admin/business/${userId}`, payload);
            if (res.data.success) {
                toast.success(res.data.message);
                fetchBusinesses();
                if (selectedBusiness?._id === userId) closeProfileModal();
            }
        } catch (err) {
            console.log("Ya err",err)
            
            toast.error('Action failed.');
        }
    };

    const handleModalPlanChangeSubmit = async (e) => {
        e.preventDefault();
        if (!changePlanModalBusiness) return;
        try {
            const formData = new FormData();
            formData.append('actionType', 'change_plan_with_slip');
            formData.append('planType', modalPlanType);
            if (modalPaymentSlip) formData.append('paymentSlip', modalPaymentSlip);

            const res = await API.put(`/admin/business/${changePlanModalBusiness._id}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data.success) {
                toast.success(res.data.message || 'Plan and payment proof updated successfully.');
                setChangePlanModalBusiness(null);
                setModalPaymentSlip(null);
                fetchBusinesses();
            }
        } catch (_) {
            toast.error('Failed to update plan and payment slip.');
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await API.put(`/admin/business/${editingBusiness._id}`, {
                actionType: 'edit_details',
                ...editingBusiness
            });
            if (res.data.success) {
                toast.success('Business details updated successfully.');
                setEditingBusiness(null);
                fetchBusinesses();
            }
        } catch (_) {
            toast.error('Failed to update business details.');
        }
    };

    const handleDelete = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this business account?')) return;
        try {
            const res = await API.delete(`/admin/business/${userId}`);
            if (res.data.success) {
                toast.success('Business deleted successfully.');
                fetchBusinesses();
            }
        } catch (_) {
            toast.error('Deletion failed.');
        }
    };

    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            <AdminSidebar activeTab='businesses'/>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
        <div className="space-y-6 max-w-7xl mx-auto">
            <div>
                <h1 className="text-2xl font-black tracking-tight">Enterprise Tenants Management</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                    View, edit, change plans, suspend, or verify payment slips
                </p>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="relative w-full md:w-80">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search by business, name or email..."
                            value={search}
                            onChange={(e) => {
                                setPage(1);
                                setSearch(e.target.value);
                            }}
                            className="w-full bg-background border border-border rounded-xl pl-9 pr-3.5 py-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setViewMode('row')}
                            className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                viewMode === 'row'
                                    ? 'bg-amber-600 text-white border-transparent'
                                    : 'bg-background border-border text-muted-foreground'
                            }`}
                        >
                            <List className="w-4 h-4" /> Row View
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-amber-600 text-white border-transparent'
                                    : 'bg-background border-border text-muted-foreground'
                            }`}
                        >
                            <LayoutGrid className="w-4 h-4" /> Grid View
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="py-20 text-center flex justify-center items-center gap-2 text-muted-foreground">
                        <Loader2 className="w-5 h-5 animate-spin" /> Loading tenant data...
                    </div>
                ) : viewMode === 'row' ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-muted text-muted-foreground uppercase border-b border-border">
                                <tr>
                                    <th className="p-3.5">Business & Owner</th>
                                    <th className="p-3.5">Location</th>
                                    <th className="p-3.5">Plan Tier</th>
                                    <th className="p-3.5">Status</th>
                                    <th className="p-3.5 text-center">Change Plan</th>
                                    <th className="p-3.5 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {businesses.map((b) => (
                                    <tr key={b._id} className="hover:bg-muted/40 transition">
                                        <td className="p-3.5">
                                            <div className="font-bold text-foreground">{b.businessName}</div>
                                            <div className="text-muted-foreground text-[11px]">{b.name} ({b.email})</div>
                                        </td>
                                        <td className="p-3.5 text-muted-foreground">{b.city}, {b.country}</td>
                                        <td className="p-3.5 font-bold uppercase text-amber-600">{b.planType}</td>
                                        <td className="p-3.5">
                                            <span
                                                className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                                                    b.planStatus === 'active'
                                                        ? 'bg-emerald-500/10 text-emerald-500'
                                                        : b.planStatus === 'pending_approval'
                                                        ? 'bg-amber-500/10 text-amber-500'
                                                        : 'bg-red-500/10 text-red-500'
                                                }`}
                                            >
                                                {b.planStatus}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setChangePlanModalBusiness(b);
                                                    setModalPlanType(b.planType || plans[0]?.slug || 'free');
                                                }}
                                                className="px-3 py-1.5 bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg font-bold text-xs transition cursor-pointer shadow-xs"
                                            >
                                                Change Plan
                                            </button>
                                        </td>
                                        <td className="p-3.5 text-center flex items-center justify-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/admin/businesses/${b._id}`)}
                                                title="View Detailed Business"
                                                className="px-2.5 py-1.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-lg font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-2xs"
                                            >
                                                <FileText className="w-3.5 h-3.5" />
                                                <span>View Detailed Business</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBusiness(b)}
                                                title="360° Profile"
                                                className="p-1.5 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white rounded-lg transition cursor-pointer"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingBusiness(b)}
                                                title="Edit Details"
                                                className="p-1.5 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white rounded-lg transition cursor-pointer"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleAction(b._id, 'suspend')}
                                                title={b.planStatus === 'suspended' ? 'Unsuspend' : 'Suspend'}
                                                className="px-2.5 py-1 bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg font-bold text-[11px] transition cursor-pointer"
                                            >
                                                {b.planStatus === 'suspended' ? 'Activate' : 'Suspend'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(b._id)}
                                                title="Delete"
                                                className="p-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition cursor-pointer"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {businesses.map((b) => (
                            <div key={b._id} className="bg-background border border-border p-4 rounded-xl space-y-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-bold text-foreground text-sm">{b.businessName}</h3>
                                        <p className="text-xs text-muted-foreground">{b.name} ({b.email})</p>
                                    </div>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/10 text-amber-500">
                                        {b.planType}
                                    </span>
                                </div>
                                <div className="text-xs text-muted-foreground space-y-1">
                                    <div><strong>Location:</strong> {b.city}, {b.country}</div>
                                    <div><strong>Status:</strong> <span className="uppercase font-semibold">{b.planStatus}</span></div>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChangePlanModalBusiness(b);
                                            setModalPlanType(b.planType || plans[0]?.slug || 'free');
                                        }}
                                        className="px-3 py-1.5 bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg font-bold text-xs transition"
                                    >
                                        Change Plan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBusiness(b)}
                                        className="flex-1 py-1.5 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white rounded-lg font-bold text-xs transition"
                                    >
                                        360° View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingBusiness(b)}
                                        className="px-3 py-1.5 bg-indigo-500/10 text-indigo-500 rounded-lg font-bold text-xs"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAction(b._id, 'suspend')}
                                        className="px-3 py-1.5 bg-amber-500/10 text-amber-600 rounded-lg font-bold text-xs"
                                    >
                                        Toggle
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(b._id)}
                                        className="p-1.5 bg-red-500/10 text-red-500 rounded-lg"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex justify-between items-center pt-4 border-t border-border text-xs text-muted-foreground">
                    <span>Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={page === 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="px-3 py-1.5 bg-muted rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-3 py-1.5 bg-muted rounded-lg disabled:opacity-50 cursor-pointer"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            {changePlanModalBusiness && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-6">
                        <div className="flex justify-between items-center border-b border-border pb-4">
                            <div>
                                <h2 className="text-base font-black text-foreground">Change Tenant Plan & Upload Proof</h2>
                                <p className="text-xs text-muted-foreground">{changePlanModalBusiness.businessName}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setChangePlanModalBusiness(null)}
                                className="p-1.5 bg-muted rounded-lg text-foreground hover:bg-muted-foreground/25 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleModalPlanChangeSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-semibold text-muted-foreground mb-1.5">
                                    Select New Plan Tier {loadingPlans && <span className="text-amber-500">(Syncing...)</span>}
                                </label>
                                <select
                                    value={modalPlanType}
                                    onChange={(e) => setModalPlanType(e.target.value)}
                                    className="w-full bg-background border border-border rounded-xl p-2.5 text-xs font-semibold text-foreground outline-none cursor-pointer focus:ring-1 focus:ring-amber-500"
                                >
                                    {plans.map((plan) => (
                                        <option key={plan.slug} value={plan.slug}>
                                            {plan.name} - {plan.price}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block font-semibold text-muted-foreground mb-1.5">Upload Payment Screenshot / Slip</label>
                                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-border rounded-xl bg-background hover:bg-muted/40 cursor-pointer transition">
                                    <Upload className="w-5 h-5 text-amber-500 mb-1" />
                                    <span className="text-xs font-medium text-foreground truncate max-w-[240px]">
                                        {modalPaymentSlip ? modalPaymentSlip.name : 'Choose payment slip image...'}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            if (e.target.files?.[0]) setModalPaymentSlip(e.target.files[0]);
                                        }}
                                    />
                                </label>
                            </div>

                            <div className="pt-4 border-t border-border flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setChangePlanModalBusiness(null)}
                                    className="px-4 py-2 bg-muted text-foreground font-bold rounded-xl cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                                >
                                    Submit Plan & Payment
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {selectedBusiness && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border w-full max-w-2xl rounded-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-border pb-4">
                            <div>
                                <h2 className="text-lg font-black text-foreground">Business 360° Profile</h2>
                                <p className="text-xs text-muted-foreground">Complete telemetry & payment history ledger</p>
                            </div>
                            <button
                                type="button"
                                onClick={closeProfileModal}
                                className="p-1.5 bg-muted rounded-lg text-foreground hover:bg-muted-foreground/20 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="bg-muted/40 p-3.5 rounded-xl border border-border space-y-1">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Business Info</span>
                                <div className="font-bold text-foreground text-sm">{selectedBusiness.businessName}</div>
                                <div>Owner: {selectedBusiness.name}</div>
                                <div>Email: {selectedBusiness.email}</div>
                                <div>Phone: {selectedBusiness.phone}</div>
                                <div>Location: {selectedBusiness.city}, {selectedBusiness.country}</div>
                            </div>

                            <div className="bg-muted/40 p-3.5 rounded-xl border border-border space-y-2">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground">Subscription & Tier</span>
                                <div className="font-bold uppercase text-amber-600 text-sm">{selectedBusiness.planType} Plan</div>
                                <div>Status: <span className="font-bold uppercase">{selectedBusiness.planStatus}</span></div>
                                <div>Registered: {new Date(selectedBusiness.createdAt).toLocaleDateString()}</div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <History className="w-4 h-4 text-amber-500" /> Payment & Plan History Ledger
                            </h4>

                            {selectedBusiness.paymentHistory && selectedBusiness.paymentHistory.length > 0 ? (
                                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                                    {selectedBusiness.paymentHistory.map((historyItem, idx) => (
                                        <div key={idx} className="p-3 bg-background border border-border rounded-xl flex items-center justify-between text-xs shadow-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold uppercase text-amber-600 px-2 py-0.5 bg-amber-500/10 rounded">
                                                    {historyItem.planType} Plan
                                                </span>
                                                <span className="text-muted-foreground text-[11px]">
                                                    {new Date(historyItem.date || historyItem.createdAt || Date.now()).toLocaleString()}
                                                </span>
                                            </div>
                                            {historyItem.slip ? (
                                                <a
                                                    href={`http://localhost:5000/${historyItem.slip}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="px-3 py-1.5 bg-primary text-primary-foreground font-bold rounded-lg text-xs hover:opacity-90"
                                                >
                                                    View Slip
                                                </a>
                                            ) : (
                                                <span className="text-muted-foreground italic text-[11px]">No Slip Attached</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : selectedBusiness.paymentSlip ? (
                                <div className="p-3 bg-background border border-border rounded-xl flex items-center justify-between text-xs shadow-xs">
                                    <div>
                                        <span className="font-bold uppercase text-amber-600 px-2 py-0.5 bg-amber-500/10 rounded">
                                            {selectedBusiness.planType} Plan
                                        </span>
                                        <span className="text-muted-foreground ml-2 text-[11px]">(Active Payment Slip)</span>
                                    </div>
                                    <a
                                        href={`http://localhost:5000/${selectedBusiness.paymentSlip}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-3 py-1.5 bg-primary text-primary-foreground font-bold rounded-lg text-xs hover:opacity-90"
                                    >
                                        View Slip
                                    </a>
                                </div>
                            ) : (
                                <div className="p-4 bg-muted/30 rounded-xl text-center text-xs text-muted-foreground">
                                    No payment slips or history recorded yet.
                                </div>
                            )}
                        </div>

                        <div className="pt-4 border-t border-border flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => handleAction(selectedBusiness._id, 'approve', selectedBusiness.planType)}
                                className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 hover:bg-emerald-700 cursor-pointer shadow-xs"
                            >
                                <Check className="w-4 h-4" /> Approve & Activate Plan
                            </button>
                            <button
                                type="button"
                                onClick={() => handleAction(selectedBusiness._id, 'suspend')}
                                className="px-4 py-2 bg-amber-600 text-white font-bold rounded-xl text-xs hover:bg-amber-700 cursor-pointer shadow-xs"
                            >
                                Toggle Suspension
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {editingBusiness && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-6">
                        <div className="flex justify-between items-center border-b border-border pb-4">
                            <h2 className="text-base font-bold text-foreground">Edit Business Details</h2>
                            <button
                                type="button"
                                onClick={() => setEditingBusiness(null)}
                                className="p-1.5 bg-muted rounded-lg cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
                            <div>
                                <label className="block font-semibold text-muted-foreground mb-1">Business Name</label>
                                <input
                                    type="text"
                                    value={editingBusiness.businessName || ''}
                                    onChange={(e) => setEditingBusiness({ ...editingBusiness, businessName: e.target.value })}
                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-muted-foreground mb-1">Owner Name</label>
                                <input
                                    type="text"
                                    value={editingBusiness.name || ''}
                                    onChange={(e) => setEditingBusiness({ ...editingBusiness, name: e.target.value })}
                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-muted-foreground mb-1">Phone Number</label>
                                <input
                                    type="text"
                                    value={editingBusiness.phone || ''}
                                    onChange={(e) => setEditingBusiness({ ...editingBusiness, phone: e.target.value })}
                                    className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1">City</label>
                                    <input
                                        type="text"
                                        value={editingBusiness.city || ''}
                                        onChange={(e) => setEditingBusiness({ ...editingBusiness, city: e.target.value })}
                                        className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1">Country</label>
                                    <input
                                        type="text"
                                        value={editingBusiness.country || ''}
                                        onChange={(e) => setEditingBusiness({ ...editingBusiness, country: e.target.value })}
                                        className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>
                            </div>
                            <div className="pt-2 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingBusiness(null)}
                                    className="px-4 py-2 bg-muted text-foreground font-bold rounded-lg cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg cursor-pointer"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
        </main>
    </div>
    );
}