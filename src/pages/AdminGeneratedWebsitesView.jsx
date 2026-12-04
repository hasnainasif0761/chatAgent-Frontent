import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
    ExternalLink,
    RefreshCw,
    Globe,
    ShieldCheck,
    ShieldOff,
    Search,
    Copy,
    Check,
    Eye,
    Trash2,
    Download,
    X,
    Crown,
    Sparkles
} from 'lucide-react';

const API_BASE =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.REACT_APP_API_BASE_URL ||
    'https://agentic-ai-website-driver.vercel.app/';

const ALLOWED_PLANS = new Set(['silver', 'golden']);

export default function AdminGeneratedWebsitesView() {
    const [loading, setLoading] = useState(false);
    const [togglingId, setTogglingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [websites, setWebsites] = useState([]);

    const [planFilter, setPlanFilter] = useState('all'); // 'all' | 'silver' | 'golden'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'live' | 'disabled'
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'name'

    const [copiedId, setCopiedId] = useState(null);
    const [inspectSite, setInspectSite] = useState(null);

    const getAuthConfig = () => {
        const token =
            localStorage.getItem('token') ||
            localStorage.getItem('authToken') ||
            sessionStorage.getItem('token');
        return {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        };
    };

    const fetchAdminWebsites = async () => {
        setLoading(true);
        try {
            const res = await axios.get(
                `${API_BASE}/api/websites`,
                getAuthConfig()
            );
            console.log("Ya website view karta waqt ka reponse ha",res.data)
            const rawList = Array.isArray(res.data?.websites) ? res.data.websites : [];
            // Keep strictly Silver and Golden plan websites
            const eligibleSites = rawList.filter((site) =>
                ALLOWED_PLANS.has(String(site.planType || '').toLowerCase())
            );
            setWebsites(eligibleSites);
        } catch (err) {
            console.error('Failed to load admin generated websites:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdminWebsites();
    }, []);

    const handleToggleStatus = async (siteId, currentStatus) => {
        setTogglingId(siteId);
        try {
            await axios.patch(
                `${API_BASE}/api/dashboard/admin/generated-websites/${siteId}/status`,
                { isPublished: !currentStatus },
                getAuthConfig()
            );
            setWebsites((prev) =>
                prev.map((item) =>
                    item._id === siteId ? { ...item, isPublished: !currentStatus } : item
                )
            );
            if (inspectSite?._id === siteId) {
                setInspectSite((prev) => (prev ? { ...prev, isPublished: !currentStatus } : null));
            }
        } catch (err) {
            console.error('Failed to toggle site status:', err);
        } finally {
            setTogglingId(null);
        }
    };

    const handleDeleteSite = async (site) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${site.businessName || site.slug}"? This action cannot be undone.`
        );
        if (!confirmed) return;

        setDeletingId(site._id);
        try {
            await axios.delete(
                `${API_BASE}/api/dashboard/admin/generated-websites/${site._id}`,
                getAuthConfig()
            );
            setWebsites((prev) => prev.filter((item) => item._id !== site._id));
            if (inspectSite?._id === site._id) {
                setInspectSite(null);
            }
        } catch (err) {
            console.error('Failed to delete generated website:', err);
        } finally {
            setDeletingId(null);
        }
    };

    const handleCopyUrl = (site) => {
        if (!site?.liveUrl) return;
        navigator.clipboard?.writeText(site.liveUrl);
        setCopiedId(site._id);
        setTimeout(() => setCopiedId(null), 1800);
    };

    // Derived stats strictly for Silver + Golden websites
    const stats = useMemo(() => {
        let publishedSites = 0;
        let silverCount = 0;
        let goldenCount = 0;

        for (const s of websites) {
            const p = String(s.planType || '').toLowerCase();
            if (s.isPublished) publishedSites += 1;
            if (p === 'silver') silverCount += 1;
            if (p === 'golden') goldenCount += 1;
        }

        return {
            totalSites: websites.length,
            publishedSites,
            silverCount,
            goldenCount
        };
    }, [websites]);

    const filteredSites = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        const list = websites.filter((s) => {
            const plan = String(s.planType || '').toLowerCase();
            if (planFilter !== 'all' && plan !== planFilter) return false;

            if (statusFilter === 'live' && !s.isPublished) return false;
            if (statusFilter === 'disabled' && s.isPublished) return false;

            if (q) {
                const haystack = [
                    s.businessName,
                    s.title,
                    s.slug,
                    s.userId?.name,
                    s.userId?.email,
                    s.agentId?.agentName,
                    s.mode
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }

            return true;
        });

        return [...list].sort((a, b) => {
            if (sortBy === 'name') {
                return String(a.businessName || '').localeCompare(String(b.businessName || ''));
            }
            const tA = new Date(a.createdAt || 0).getTime();
            const tB = new Date(b.createdAt || 0).getTime();
            return sortBy === 'oldest' ? tA - tB : tB - tA;
        });
    }, [websites, planFilter, statusFilter, searchQuery, sortBy]);

    const handleExportCsv = () => {
        if (filteredSites.length === 0) return;

        const headers = ['Business Name', 'Slug', 'Plan', 'Mode', 'Owner', 'Email', 'Agent', 'Version', 'Status', 'Live URL'];
        const rows = filteredSites.map((s) => [
            s.businessName || '',
            s.slug || '',
            String(s.planType || '').toUpperCase(),
            s.mode || '',
            s.userId?.name || '',
            s.userId?.email || '',
            s.agentId?.agentName || '',
            `v${s.version || 1}`,
            s.isPublished ? 'Live' : 'Disabled',
            s.liveUrl || ''
        ]);

        const csvContent = [headers, ...rows]
            .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `generated-websites-${planFilter}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-5">
            {/* Header + Export + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Globe className="w-5 h-5 text-primary" />
                        <span>Silver & Golden Websites Overview</span>
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Manage and monitor Silver and Golden tier live websites, versions, and publish status
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={filteredSites.length === 0}
                        onClick={handleExportCsv}
                        className="px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-50 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                    </button>

                    <button
                        type="button"
                        onClick={fetchAdminWebsites}
                        className="px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Summary Cards (Only Silver & Golden) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-border bg-card">
                    <p className="text-[11px] text-muted-foreground">Total Tier Sites</p>
                    <p className="text-xl font-bold mt-0.5">{stats.totalSites}</p>
                </div>
                <div className="p-3.5 rounded-xl border border-border bg-card">
                    <p className="text-[11px] text-muted-foreground">Live / Published</p>
                    <p className="text-xl font-bold mt-0.5 text-emerald-600">{stats.publishedSites}</p>
                </div>
                <div className="p-3.5 rounded-xl border border-border bg-card">
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-sky-500" />
                        <span>Silver Plan Sites</span>
                    </p>
                    <p className="text-xl font-bold mt-0.5 text-sky-600">{stats.silverCount}</p>
                </div>
                <div className="p-3.5 rounded-xl border border-border bg-card">
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-500" />
                        <span>Golden Plan Sites</span>
                    </p>
                    <p className="text-xl font-bold mt-0.5 text-amber-600">{stats.goldenCount}</p>
                </div>
            </div>

            {/* Filter Pills + Search + Status & Sort Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Plan Filter Pills: Only All (Silver + Golden), Silver, Golden */}
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'all', label: `All (${stats.totalSites})` },
                        { key: 'silver', label: `Silver (${stats.silverCount})` },
                        { key: 'golden', label: `Golden (${stats.goldenCount})` }
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setPlanFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                planFilter === tab.key
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-card border-border text-foreground hover:bg-muted'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search, Status Filter, Sort */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[210px] flex-1 sm:flex-initial">
                        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search business, user, slug..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border bg-card text-xs outline-none focus:ring-2 focus:ring-primary/40"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-xs font-medium outline-none cursor-pointer"
                    >
                        <option value="all">All Status</option>
                        <option value="live">Live Only</option>
                        <option value="disabled">Disabled Only</option>
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-card text-xs font-medium outline-none cursor-pointer"
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="name">Business (A–Z)</option>
                    </select>
                </div>
            </div>

            {/* Websites Table */}
            <div className="border border-border rounded-xl overflow-x-auto bg-card">
                <table className="w-full text-left border-collapse text-xs">
                    <thead>
                        <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                            <th className="py-3 px-4 font-semibold">Business</th>
                            <th className="py-3 px-4 font-semibold">User / Agent</th>
                            <th className="py-3 px-4 font-semibold">Plan & Mode</th>
                            <th className="py-3 px-4 font-semibold">Version</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {filteredSites.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                                    No {planFilter === 'all' ? 'Silver or Golden' : planFilter} websites found matching your filters.
                                </td>
                            </tr>
                        ) : (
                            filteredSites.map((site) => {
                                const isGolden = String(site.planType || '').toLowerCase() === 'golden';
                                return (
                                    <tr key={site._id} className="hover:bg-muted/30">
                                        <td className="py-3 px-4">
                                            <p className="font-bold text-foreground">{site.businessName}</p>
                                            <p className="text-[11px] text-muted-foreground">{site.slug}</p>
                                        </td>
                                        <td className="py-3 px-4">
                                            <p className="font-medium">
                                                {site.userId?.name || site.userId?.email || 'User'}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Agent: {site.agentId?.agentName || 'N/A'}
                                            </p>
                                        </td>
                                        <td className="py-3 px-4">
                                            <span
                                                className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] mr-1.5 ${
                                                    isGolden
                                                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                                        : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                                }`}
                                            >
                                                {site.planType}
                                            </span>
                                            {site.mode && (
                                                <span className="px-2 py-0.5 rounded-full bg-muted text-foreground font-semibold capitalize text-[10px]">
                                                    {site.mode}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 font-semibold">v{site.version || 1}</td>
                                        <td className="py-3 px-4">
                                            {site.isPublished ? (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-[10px]">
                                                    Live
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-600 font-semibold text-[10px]">
                                                    Disabled
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                {/* Inspect Details */}
                                                <button
                                                    type="button"
                                                    onClick={() => setInspectSite(site)}
                                                    title="Inspect Website Details"
                                                    className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground cursor-pointer"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>

                                                {/* Copy Live Link */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopyUrl(site)}
                                                    title="Copy Live URL"
                                                    className="p-1.5 rounded-lg border border-border hover:bg-muted text-foreground cursor-pointer"
                                                >
                                                    {copiedId === site._id ? (
                                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5" />
                                                    )}
                                                </button>

                                                {/* Open Live Preview */}
                                                <a
                                                    href={site.liveUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="px-2.5 py-1.5 rounded-lg border border-border hover:bg-muted font-medium inline-flex items-center gap-1"
                                                >
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                    <span>Preview</span>
                                                </a>

                                                {/* Publish / Unpublish Toggle */}
                                                <button
                                                    type="button"
                                                    disabled={togglingId === site._id}
                                                    onClick={() =>
                                                        handleToggleStatus(site._id, site.isPublished)
                                                    }
                                                    className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                                        site.isPublished
                                                            ? 'bg-red-500/10 text-red-600 hover:bg-red-500/20'
                                                            : 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20'
                                                    }`}
                                                >
                                                    {site.isPublished ? (
                                                        <>
                                                            <ShieldOff className="w-3.5 h-3.5" />
                                                            <span>Disable</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <ShieldCheck className="w-3.5 h-3.5" />
                                                            <span>Enable</span>
                                                        </>
                                                    )}
                                                </button>

                                                {/* Delete Website */}
                                                <button
                                                    type="button"
                                                    disabled={deletingId === site._id}
                                                    onClick={() => handleDeleteSite(site)}
                                                    title="Delete Website"
                                                    className="p-1.5 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 cursor-pointer disabled:opacity-50"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Quick Inspect Details Modal */}
            {inspectSite && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-card border border-border w-full max-w-lg rounded-2xl p-5 shadow-2xl space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h3 className="text-sm font-bold">{inspectSite.businessName}</h3>
                                <p className="text-[11px] text-muted-foreground">{inspectSite.slug}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectSite(null)}
                                className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 rounded-xl bg-muted/40 border border-border">
                                <p className="text-[11px] text-muted-foreground">Plan Tier</p>
                                <p className="font-bold uppercase mt-0.5">{inspectSite.planType}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/40 border border-border">
                                <p className="text-[11px] text-muted-foreground">Status & Version</p>
                                <p className="font-bold mt-0.5">
                                    {inspectSite.isPublished ? 'Live' : 'Disabled'} (v{inspectSite.version || 1})
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/40 border border-border">
                                <p className="text-[11px] text-muted-foreground">Owner</p>
                                <p className="font-semibold mt-0.5 truncate">
                                    {inspectSite.userId?.name || 'N/A'}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                    {inspectSite.userId?.email || ''}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/40 border border-border">
                                <p className="text-[11px] text-muted-foreground">Agent</p>
                                <p className="font-semibold mt-0.5 truncate">
                                    {inspectSite.agentId?.agentName || 'N/A'}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Mode: {inspectSite.mode || 'default'}
                                </p>
                            </div>
                        </div>

                        {inspectSite.prompt && (
                            <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                                <p className="text-[11px] text-muted-foreground font-semibold">Generation Prompt</p>
                                <p className="text-foreground/90 whitespace-pre-wrap max-h-32 overflow-y-auto leading-relaxed">
                                    {inspectSite.prompt}
                                </p>
                            </div>
                        )}

                        <div className="flex items-center gap-2 bg-background border border-border rounded-xl p-2">
                            <input
                                type="text"
                                readOnly
                                value={inspectSite.liveUrl || ''}
                                className="flex-1 bg-transparent outline-none font-mono text-[11px]"
                            />
                            <button
                                type="button"
                                onClick={() => handleCopyUrl(inspectSite)}
                                className="px-2.5 py-1.5 rounded-lg bg-muted hover:bg-muted/80 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                                {copiedId === inspectSite._id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>Copy</span>
                            </button>
                            <a
                                href={inspectSite.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold inline-flex items-center gap-1"
                            >
                                <span>Open</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}