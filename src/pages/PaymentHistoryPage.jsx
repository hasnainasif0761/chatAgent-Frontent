import React, { useEffect, useMemo, useState } from 'react';
import {
    Receipt,
    CheckCircle2,
    Clock,
    XCircle,
    FileText,
    RefreshCw,
    CreditCard,
    Sparkles,
    Calendar,
    ShieldCheck,
    ExternalLink,
    Filter,
    Sun,
    Moon
} from 'lucide-react';
import API from '../services/api';

const STATUS_BADGES = {
    approved: {
        label: 'Approved',
        light: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Icon: CheckCircle2
    },
    active: {
        label: 'Active',
        light: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        Icon: CheckCircle2
    },
    pending_approval: {
        label: 'Pending Verification',
        light: 'bg-amber-50 text-amber-700 border-amber-200',
        dark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        Icon: Clock
    },
    rejected: {
        label: 'Rejected',
        light: 'bg-rose-50 text-rose-700 border-rose-200',
        dark: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        Icon: XCircle
    },
    expired: {
        label: 'Expired',
        light: 'bg-slate-100 text-slate-600 border-slate-200',
        dark: 'bg-slate-800 text-slate-400 border-slate-700',
        Icon: XCircle
    }
};

function readThemeFromStorage() {
    const raw = (localStorage.getItem('theme') || 'light').toLowerCase().trim();
    return raw === 'dark' ? 'dark' : 'light';
}

export default function PaymentHistoryPage() {
    const [theme, setTheme] = useState(readThemeFromStorage);
    const isDark = theme === 'dark';

    const [payments, setPayments] = useState([]);
    const [currentPlan, setCurrentPlan] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Sidebar ya doosre tabs se localStorage('theme') change ho toh sync karein
    useEffect(() => {
        const syncTheme = () => {
            const latest = readThemeFromStorage();
            setTheme((prev) => (prev !== latest ? latest : prev));
        };

        window.addEventListener('storage', syncTheme);
        window.addEventListener('themeChange', syncTheme);
        const intervalId = setInterval(syncTheme, 400);

        return () => {
            window.removeEventListener('storage', syncTheme);
            window.removeEventListener('themeChange', syncTheme);
            clearInterval(intervalId);
        };
    }, []);

    const handleThemeToggle = () => {
        const next = isDark ? 'light' : 'dark';
        localStorage.setItem('theme', next);
        setTheme(next);
        window.dispatchEvent(new Event('themeChange'));
    };

    const fetchPaymentHistory = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await API.get('/auth/payment-history');
            setPayments(Array.isArray(res.data?.payments) ? res.data.payments : []);
            setCurrentPlan(res.data?.currentPlan || null);
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to load payment history.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPaymentHistory();
    }, []);

    const filteredPayments = useMemo(() => {
        if (statusFilter === 'all') return payments;
        return payments.filter((p) => (p.status || 'pending_approval') === statusFilter);
    }, [payments, statusFilter]);

    const stats = useMemo(() => {
        let totalSpent = 0;
        let approvedCount = 0;
        let pendingCount = 0;

        payments.forEach((p) => {
            const st = p.status || 'pending_approval';
            if (st === 'approved' || st === 'active') {
                approvedCount += 1;
                totalSpent += Number(p.amount) || 0;
            } else if (st === 'pending_approval') {
                pendingCount += 1;
            }
        });

        return { totalSpent, approvedCount, pendingCount };
    }, [payments]);

    const formatDate = (val, withTime = false) => {
        if (!val) return '—';
        const opts = withTime
            ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
            : { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(val).toLocaleDateString('en-PK', opts);
    };

    const getSlipUrl = (slipPath) => {
        if (!slipPath) return null;
        if (/^https?:\/\//i.test(slipPath)) return slipPath;
        const cleanPath = String(slipPath).replace(/\\/g, '/').replace(/^\/+/, '');
        const baseUrl = (API.defaults?.baseURL || '').replace(/\/api\/?$/, '');
        return `${baseUrl}/${cleanPath}`;
    };

    const planBadge =
        STATUS_BADGES[currentPlan?.planStatus || 'active'] || STATUS_BADGES.active;
    const PlanStatusIcon = planBadge.Icon;

    const cardSurface = isDark
        ? 'bg-slate-900/90 border-slate-800 shadow-lg shadow-black/20'
        : 'bg-white border-slate-200 shadow-2xs';

    return (
        <div
            className={`min-h-screen transition-colors duration-300 ${
                isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
            }`}
        >
            <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
                {/* Top Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <h1
                                className={`text-xl font-extrabold tracking-tight ${
                                    isDark ? 'text-white' : 'text-slate-900'
                                }`}
                            >
                                Billing & Payment History
                            </h1>
                            <p
                                className={`text-xs ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                Track your subscription plans, payment receipts, and verification status
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={handleThemeToggle}
                            aria-label="Toggle color theme"
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                                isDark
                                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs'
                            }`}
                        >
                            {isDark ? (
                                <>
                                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Light</span>
                                </>
                            ) : (
                                <>
                                    <Moon className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>Dark</span>
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={fetchPaymentHistory}
                            disabled={loading}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                                isDark
                                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs'
                            }`}
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                            <span>Refresh Records</span>
                        </button>
                    </div>
                </div>

                {/* Current Subscription & KPI Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 text-white rounded-2xl p-5 flex flex-col justify-between shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Active Subscription</span>
                                </div>
                                <h2 className="text-2xl font-extrabold mt-1">
                                    {String(currentPlan?.planType || 'FREE').toUpperCase()} PLAN
                                </h2>
                            </div>

                            <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${planBadge.dark}`}
                            >
                                <PlanStatusIcon className="w-3 h-3" />
                                <span>{planBadge.label}</span>
                            </span>
                        </div>

                        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <span className="text-slate-400 text-[11px] flex items-center gap-1">
                                    <Calendar className="w-3 h-3" /> Started On
                                </span>
                                <div className="font-semibold text-white mt-0.5">
                                    {formatDate(currentPlan?.planStartedAt)}
                                </div>
                            </div>
                            <div>
                                <span className="text-slate-400 text-[11px] flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> Valid Until
                                </span>
                                <div className="font-semibold text-white mt-0.5">
                                    {formatDate(currentPlan?.planExpiresAt)}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className={`border rounded-2xl p-5 flex flex-col justify-between ${cardSurface}`}>
                        <div className="flex items-center justify-between">
                            <span
                                className={`text-xs font-semibold ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                Approved Payments
                            </span>
                            <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                    isDark
                                        ? 'bg-emerald-500/15 text-emerald-400'
                                        : 'bg-emerald-50 text-emerald-600'
                                }`}
                            >
                                <CheckCircle2 className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <div
                                className={`text-2xl font-extrabold ${
                                    isDark ? 'text-white' : 'text-slate-900'
                                }`}
                            >
                                {stats.approvedCount}
                            </div>
                            <p
                                className={`text-[11px] mt-0.5 ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                Total Verified: ${stats.totalSpent.toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <div className={`border rounded-2xl p-5 flex flex-col justify-between ${cardSurface}`}>
                        <div className="flex items-center justify-between">
                            <span
                                className={`text-xs font-semibold ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                Pending Approval
                            </span>
                            <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                    isDark
                                        ? 'bg-amber-500/15 text-amber-400'
                                        : 'bg-amber-50 text-amber-600'
                                }`}
                            >
                                <Clock className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-4">
                            <div
                                className={`text-2xl font-extrabold ${
                                    isDark ? 'text-white' : 'text-slate-900'
                                }`}
                            >
                                {stats.pendingCount}
                            </div>
                            <p
                                className={`text-[11px] mt-0.5 ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                {stats.pendingCount > 0
                                    ? 'Awaiting admin verification'
                                    : 'All receipts verified'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Filter Bar + Table Container */}
                <div className={`border rounded-2xl overflow-hidden ${cardSurface}`}>
                    <div
                        className={`p-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                            isDark ? 'border-slate-800' : 'border-slate-200'
                        }`}
                    >
                        <div
                            className={`flex items-center gap-2 text-xs font-bold ${
                                isDark ? 'text-slate-200' : 'text-slate-800'
                            }`}
                        >
                            <Filter
                                className={`w-3.5 h-3.5 ${
                                    isDark ? 'text-cyan-400' : 'text-indigo-600'
                                }`}
                            />
                            <span>Transaction Logs ({filteredPayments.length})</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { id: 'all', label: 'All' },
                                { id: 'approved', label: 'Approved' },
                                { id: 'pending_approval', label: 'Pending' },
                                { id: 'rejected', label: 'Rejected' }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                        statusFilter === tab.id
                                            ? isDark
                                                ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                                                : 'bg-indigo-600 text-white'
                                            : isDark
                                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <div
                            className={`p-12 text-center text-xs ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                        >
                            Loading your payment history...
                        </div>
                    ) : error ? (
                        <div
                            className={`p-6 text-center text-xs ${
                                isDark
                                    ? 'text-rose-300 bg-rose-500/10'
                                    : 'text-rose-600 bg-rose-50/50'
                            }`}
                        >
                            {error}
                        </div>
                    ) : filteredPayments.length === 0 ? (
                        <div className="p-12 text-center space-y-2">
                            <CreditCard
                                className={`w-9 h-9 mx-auto ${
                                    isDark ? 'text-slate-600' : 'text-slate-300'
                                }`}
                            />
                            <div
                                className={`text-sm font-bold ${
                                    isDark ? 'text-slate-200' : 'text-slate-800'
                                }`}
                            >
                                No Payment Records
                            </div>
                            <p
                                className={`text-xs max-w-sm mx-auto ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                No transactions match this filter. Submitted payment slips and subscription renewals appear here automatically.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr
                                        className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                                            isDark
                                                ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                                                : 'bg-slate-50 border-slate-200 text-slate-500'
                                        }`}
                                    >
                                        <th className="py-3.5 px-4">Date & Time</th>
                                        <th className="py-3.5 px-4">Subscription Plan</th>
                                        <th className="py-3.5 px-4">Amount</th>
                                        <th className="py-3.5 px-4">Payment Method</th>
                                        <th className="py-3.5 px-4">Receipt / Slip</th>
                                        <th className="py-3.5 px-4">Verified By</th>
                                        <th className="py-3.5 px-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody
                                    className={`divide-y text-xs ${
                                        isDark
                                            ? 'divide-slate-800/80 text-slate-300'
                                            : 'divide-slate-100 text-slate-700'
                                    }`}
                                >
                                    {filteredPayments.map((item, idx) => {
                                        const stKey = item.status || 'pending_approval';
                                        const badge =
                                            STATUS_BADGES[stKey] || STATUS_BADGES.pending_approval;
                                        const StatusIcon = badge.Icon;
                                        const slipUrl = getSlipUrl(item.slip || item.paymentSlip);
                                        const amountVal = Number(item.amount) || 0;

                                        return (
                                            <tr
                                                key={item._id || idx}
                                                className={`transition ${
                                                    isDark
                                                        ? 'hover:bg-slate-800/50'
                                                        : 'hover:bg-slate-50/80'
                                                }`}
                                            >
                                                <td
                                                    className={`py-3.5 px-4 whitespace-nowrap ${
                                                        isDark ? 'text-slate-400' : 'text-slate-600'
                                                    }`}
                                                >
                                                    {formatDate(item.date, true)}
                                                </td>
                                                <td
                                                    className={`py-3.5 px-4 font-bold ${
                                                        isDark ? 'text-white' : 'text-slate-900'
                                                    }`}
                                                >
                                                    {item.planName ||
                                                        `${String(item.planType || 'free').toUpperCase()} Plan`}
                                                </td>
                                                <td
                                                    className={`py-3.5 px-4 font-bold ${
                                                        isDark ? 'text-cyan-300' : 'text-slate-900'
                                                    }`}
                                                >
                                                    {amountVal === 0
                                                        ? 'Free'
                                                        : `${item.currency === 'PKR' ? 'Rs ' : '$'}${amountVal}`}
                                                </td>
                                                <td
                                                    className={`py-3.5 px-4 ${
                                                        isDark ? 'text-slate-400' : 'text-slate-600'
                                                    }`}
                                                >
                                                    {item.paymentMethod || 'JazzCash Manual'}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    {slipUrl ? (
                                                        <a
                                                            href={slipUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold transition ${
                                                                isDark
                                                                    ? 'bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
                                                                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                                            }`}
                                                        >
                                                            <FileText className="w-3.5 h-3.5" />
                                                            <span>View Slip</span>
                                                            <ExternalLink className="w-3 h-3" />
                                                        </a>
                                                    ) : (
                                                        <span
                                                            className={
                                                                isDark
                                                                    ? 'text-slate-600'
                                                                    : 'text-slate-400'
                                                            }
                                                        >
                                                            No Slip
                                                        </span>
                                                    )}
                                                </td>
                                                <td
                                                    className={`py-3.5 px-4 ${
                                                        isDark ? 'text-slate-400' : 'text-slate-500'
                                                    }`}
                                                >
                                                    {item.updatedBy || 'System'}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                                                            isDark ? badge.dark : badge.light
                                                        }`}
                                                    >
                                                        <StatusIcon className="w-3 h-3" />
                                                        <span>{badge.label}</span>
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}