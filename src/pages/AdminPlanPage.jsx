import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    Edit3,
    Trash2,
    Copy,
    Sparkles,
    Power,
    Code2,
    Search,
    Layers,
    Check,
    X,
    Loader2,
    SlidersHorizontal,
    Infinity as InfinityIcon
} from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';
import AdminSidebar from '../components/AdminSidebar';

const EMPTY_PLAN_FORM = {
    name: '',
    slug: '',
    priceMonthly: 0,
    currency: 'USD',
    validityDays: 30,
    messageQuota: 500,
    isUnlimited: false,
    maxWebsites: 1,
    standardMaxImages: 2,
    customMaxImages: 4,
    customAllowed: false,
    customPromptMaxChars: 500,
    isPopular: false,
    isActive: true,
    description: '',
    featuresText: 'Multi-band business landing page\nAI chat widget integration\nResponsive layout'
};

const DEFAULT_PLANS = [
    {
        _id: 'plan-free',
        name: 'Free',
        slug: 'free',
        priceMonthly: 0,
        currency: 'USD',
        validityDays: 30,
        messageQuota: 15,
        isUnlimited: false,
        maxWebsites: 1,
        standardMaxImages: 1,
        customMaxImages: 0,
        customAllowed: false,
        customPromptMaxChars: 0,
        isPopular: false,
        isActive: true,
        description: 'Trial tier — 15 chats & 1 generated website.',
        features: ['15 Messages Trial Limit', '1 generated website', 'Basic AI chat widget']
    },
    {
        _id: 'plan-basic',
        name: 'Basic',
        slug: 'basic',
        priceMonthly: 29,
        currency: 'USD',
        validityDays: 30,
        messageQuota: 500,
        isUnlimited: false,
        maxWebsites: 2,
        standardMaxImages: 2,
        customMaxImages: 2,
        customAllowed: true,
        customPromptMaxChars: 400,
        isPopular: false,
        isActive: true,
        description: 'Starter tier for small businesses.',
        features: ['500 Messages Quota', 'Up to 2 websites', 'Chat & form widget']
    },
    {
        _id: 'plan-silver',
        name: 'Silver',
        slug: 'silver',
        priceMonthly: 79,
        currency: 'USD',
        validityDays: 30,
        messageQuota: 3000,
        isUnlimited: false,
        maxWebsites: 5,
        standardMaxImages: 4,
        customMaxImages: 6,
        customAllowed: true,
        customPromptMaxChars: 1200,
        isPopular: true,
        isActive: true,
        description: 'Recommended growth tier with 3,000 chats.',
        features: ['3,000 Messages Quota', 'Up to 5 websites', 'Voice call + chat + form']
    },
    {
        _id: 'plan-golden',
        name: 'Golden',
        slug: 'golden',
        priceMonthly: 149,
        currency: 'USD',
        validityDays: 30,
        messageQuota: 0,
        isUnlimited: true,
        maxWebsites: 15,
        standardMaxImages: 6,
        customMaxImages: 12,
        customAllowed: true,
        customPromptMaxChars: 2500,
        isPopular: false,
        isActive: true,
        description: 'Unlimited chats with 30-day validity.',
        features: ['Unlimited Messages', 'Up to 15 websites', 'Priority AI generation']
    }
];

const normalizeSlug = (value = '') =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

export default function PlansPage() {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const [editingPlanId, setEditingPlanId] = useState(null);
    const [form, setForm] = useState(EMPTY_PLAN_FORM);
    const [autoSlug, setAutoSlug] = useState(true);
    const [inspectPlan, setInspectPlan] = useState(null);

    const fetchPlans = useCallback(async () => {
        try {
            setLoading(true);
            const res = await API.get('/admin/plans');
            if (res.data?.success && Array.isArray(res.data.plans)) {
                setPlans(res.data.plans);
            } else {
                setPlans(DEFAULT_PLANS);
            }
        } catch (_) {
            setPlans((prev) => (prev.length ? prev : DEFAULT_PLANS));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPlans();
    }, [fetchPlans]);

    const resetForm = () => {
        setEditingPlanId(null);
        setForm(EMPTY_PLAN_FORM);
        setAutoSlug(true);
    };

    const handleNameChange = (value) => {
        setForm((prev) => ({
            ...prev,
            name: value,
            slug: autoSlug ? normalizeSlug(value) : prev.slug
        }));
    };

    const handleSlugChange = (value) => {
        setAutoSlug(false);
        setForm((prev) => ({
            ...prev,
            slug: normalizeSlug(value)
        }));
    };

    const buildPayloadFromForm = () => {
        const cleanSlug = normalizeSlug(form.slug || form.name);
        const features = form.featuresText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
        const isUnlimited = Boolean(form.isUnlimited);

        return {
            name: form.name.trim(),
            slug: cleanSlug,
            priceMonthly: Number(form.priceMonthly) || 0,
            currency: form.currency || 'USD',
            validityDays: Math.max(1, Number(form.validityDays) || 30),
            messageQuota: isUnlimited ? 0 : Math.max(0, Number(form.messageQuota) || 0),
            isUnlimited,
            maxWebsites: Math.max(1, Number(form.maxWebsites) || 1),
            standardMaxImages: Math.max(0, Number(form.standardMaxImages) || 0),
            customMaxImages: Math.max(0, Number(form.customMaxImages) || 0),
            customAllowed: Boolean(form.customAllowed),
            customPromptMaxChars: Math.max(0, Number(form.customPromptMaxChars) || 0),
            isPopular: Boolean(form.isPopular),
            isActive: Boolean(form.isActive),
            description: form.description.trim(),
            features
        };
    };

    const handleSubmitPlan = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) {
            toast.error('Please enter a plan name.');
            return;
        }

        const payload = buildPayloadFromForm();
        if (!payload.slug) {
            toast.error('Valid plan slug is required.');
            return;
        }

        try {
            setSaving(true);
            if (editingPlanId) {
                try {
                    const res = await API.put(`/admin/plans/${editingPlanId}`, payload);
                    if (res.data?.success && res.data.plan) {
                        setPlans((prev) =>
                            prev.map((p) => (p._id === editingPlanId ? res.data.plan : p))
                        );
                    } else {
                        setPlans((prev) =>
                            prev.map((p) => (p._id === editingPlanId ? { ...p, ...payload } : p))
                        );
                    }
                } catch (_) {
                    setPlans((prev) =>
                        prev.map((p) => (p._id === editingPlanId ? { ...p, ...payload } : p))
                    );
                }
                toast.success('Plan updated successfully.');
            } else {
                let createdPlan = {
                    _id: `plan-${Date.now()}`,
                    ...payload
                };
                try {
                    const res = await API.post('/admin/plans', payload);
                    if (res.data?.success && res.data.plan) {
                        createdPlan = res.data.plan;
                    }
                } catch (_) {
                    // Fallback local add
                }
                setPlans((prev) => [createdPlan, ...prev]);
                toast.success('New plan created.');
            }
            resetForm();
        } finally {
            setSaving(false);
        }
    };

    const handleEditClick = (plan) => {
        setEditingPlanId(plan._id);
        setAutoSlug(false);
        setForm({
            name: plan.name || '',
            slug: plan.slug || '',
            priceMonthly: plan.priceMonthly ?? 0,
            currency: plan.currency || 'USD',
            validityDays: plan.validityDays ?? 30,
            messageQuota: plan.messageQuota ?? 500,
            isUnlimited: Boolean(plan.isUnlimited),
            maxWebsites: plan.maxWebsites ?? 1,
            standardMaxImages: plan.standardMaxImages ?? 2,
            customMaxImages: plan.customMaxImages ?? 4,
            customAllowed: Boolean(plan.customAllowed),
            customPromptMaxChars: plan.customPromptMaxChars ?? 500,
            isPopular: Boolean(plan.isPopular),
            isActive: plan.isActive !== false,
            description: plan.description || '',
            featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDeletePlan = async (plan) => {
        if (!window.confirm(`Delete "${plan.name}" plan?`)) return;
        try {
            await API.delete(`/admin/plans/${plan._id}`);
        } catch (_) { }
        setPlans((prev) => prev.filter((p) => p._id !== plan._id));
        if (editingPlanId === plan._id) resetForm();
        toast.success(`"${plan.name}" deleted.`);
    };

    const handleToggleActive = async (plan) => {
        const nextActive = !plan.isActive;
        try {
            await API.put(`/admin/plans/${plan._id}`, { isActive: nextActive });
        } catch (_) { }
        setPlans((prev) =>
            prev.map((p) => (p._id === plan._id ? { ...p, isActive: nextActive } : p))
        );
        toast.info(`${plan.name} marked as ${nextActive ? 'Active' : 'Inactive'}.`);
    };

    const handleSetPopular = async (plan) => {
        try {
            await API.put(`/admin/plans/${plan._id}/popular`);
        } catch (_) { }
        setPlans((prev) =>
            prev.map((p) => ({
                ...p,
                isPopular: p._id === plan._id ? !p.isPopular : false
            }))
        );
        toast.success(`Featured status updated for "${plan.name}".`);
    };

    const handleDuplicatePlan = async (plan) => {
        const copySlug = normalizeSlug(`${plan.slug || plan.name}-copy`);
        const copyPayload = {
            ...plan,
            name: `${plan.name} Copy`,
            slug: copySlug,
            isPopular: false
        };
        delete copyPayload._id;

        let created = { _id: `plan-${Date.now()}`, ...copyPayload };
        try {
            const res = await API.post('/admin/plans', copyPayload);
            if (res.data?.success && res.data.plan) created = res.data.plan;
        } catch (_) { }
        setPlans((prev) => [created, ...prev]);
        toast.success(`Duplicated "${plan.name}".`);
    };

    const filteredPlans = useMemo(() => {
        return plans.filter((plan) => {
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'active' && plan.isActive) ||
                (statusFilter === 'inactive' && !plan.isActive);

            const q = search.trim().toLowerCase();
            const matchesQuery =
                !q ||
                (plan.name || '').toLowerCase().includes(q) ||
                (plan.slug || '').toLowerCase().includes(q);

            return matchesStatus && matchesQuery;
        });
    }, [plans, search, statusFilter]);

    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            <AdminSidebar
                activeTab="plans"
            />

            <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full space-y-6">
                <div className="space-y-8 max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
                                <Layers className="w-6 h-6 text-amber-500" />
                                <span>Dynamic Subscription & AI Plans</span>
                            </h1>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Configure chat message quotas, validity cycles, website limits, and custom AI rules
                            </p>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>{plans.length} Configured Tiers</span>
                        </div>
                    </div>

                    {/* Create / Edit Plan Form Card */}
                    <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-6">
                        <div className="flex justify-between items-center border-b border-border pb-4">
                            <div>
                                <h2 className="text-base font-bold text-foreground">
                                    {editingPlanId ? 'Edit Existing Plan' : 'Create New Plan'}
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Set chat quota, validity days, website count, and image generation caps
                                </p>
                            </div>
                            {editingPlanId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" /> Cancel Edit
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSubmitPlan} className="space-y-5 text-xs">
                            {/* Row 1: Identity, Price & Validity */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Plan Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.name}
                                        onChange={(e) => handleNameChange(e.target.value)}
                                        placeholder="e.g., Silver"
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Plan Slug / Key *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.slug}
                                        onChange={(e) => handleSlugChange(e.target.value)}
                                        placeholder="e.g., silver"
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground font-mono outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Price</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={form.priceMonthly}
                                        onChange={(e) => setForm((prev) => ({ ...prev, priceMonthly: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Currency</label>
                                    <select
                                        value={form.currency}
                                        onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground font-semibold outline-none cursor-pointer focus:ring-1 focus:ring-amber-500"
                                    >
                                        <option value="USD">USD ($)</option>
                                        <option value="PKR">PKR (Rs)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Validity (Days)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={form.validityDays}
                                        onChange={(e) => setForm((prev) => ({ ...prev, validityDays: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>
                            </div>

                            {/* Row 2: Chat Quota & Site/Image Quotas */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">
                                        Chat Messages Quota
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        disabled={form.isUnlimited}
                                        value={form.isUnlimited ? '' : form.messageQuota}
                                        placeholder={form.isUnlimited ? 'Unlimited enabled' : 'e.g., 500'}
                                        onChange={(e) => setForm((prev) => ({ ...prev, messageQuota: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500 disabled:opacity-50"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Max Websites</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={form.maxWebsites}
                                        onChange={(e) => setForm((prev) => ({ ...prev, maxWebsites: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Standard Images Limit</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={form.standardMaxImages}
                                        onChange={(e) => setForm((prev) => ({ ...prev, standardMaxImages: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Custom Images Limit</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={form.customMaxImages}
                                        onChange={(e) => setForm((prev) => ({ ...prev, customMaxImages: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Custom Prompt Max Chars</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="50"
                                        value={form.customPromptMaxChars}
                                        onChange={(e) => setForm((prev) => ({ ...prev, customPromptMaxChars: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>
                            </div>

                            {/* Row 3: Description & Features */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">Short Description</label>
                                    <input
                                        type="text"
                                        value={form.description}
                                        onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                                        placeholder="Who this plan is built for..."
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-muted-foreground mb-1.5">
                                        Plan Features (one per line)
                                    </label>
                                    <textarea
                                        rows="2"
                                        value={form.featuresText}
                                        onChange={(e) => setForm((prev) => ({ ...prev, featuresText: e.target.value }))}
                                        className="w-full bg-background border border-border rounded-xl p-2.5 text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>
                            </div>

                            {/* Row 4: Flags & Submit */}
                            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border">
                                <div className="flex flex-wrap items-center gap-6">
                                    <label className="inline-flex items-center gap-2 font-semibold text-foreground cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.isUnlimited}
                                            onChange={(e) => setForm((prev) => ({ ...prev, isUnlimited: e.target.checked }))}
                                            className="rounded accent-amber-600 w-4 h-4"
                                        />
                                        <span>Unlimited Chats</span>
                                    </label>

                                    <label className="inline-flex items-center gap-2 font-semibold text-foreground cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.customAllowed}
                                            onChange={(e) => setForm((prev) => ({ ...prev, customAllowed: e.target.checked }))}
                                            className="rounded accent-amber-600 w-4 h-4"
                                        />
                                        <span>Allow Custom Prompts</span>
                                    </label>

                                    <label className="inline-flex items-center gap-2 font-semibold text-foreground cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.isPopular}
                                            onChange={(e) => setForm((prev) => ({ ...prev, isPopular: e.target.checked }))}
                                            className="rounded accent-amber-600 w-4 h-4"
                                        />
                                        <span>Mark as Popular</span>
                                    </label>

                                    <label className="inline-flex items-center gap-2 font-semibold text-foreground cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.isActive}
                                            onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                                            className="rounded accent-amber-600 w-4 h-4"
                                        />
                                        <span>Active Plan</span>
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-xs"
                                >
                                    {saving ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : editingPlanId ? (
                                        <Check className="w-4 h-4" />
                                    ) : (
                                        <Plus className="w-4 h-4" />
                                    )}
                                    <span>{editingPlanId ? 'Update Plan' : 'Create Plan'}</span>
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Plans Table Card */}
                    <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-5">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h3 className="text-base font-bold text-foreground">All Configured Plans</h3>
                                <p className="text-xs text-muted-foreground">
                                    Chat quotas, validity cycles, website limits, and quick actions
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-64">
                                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search plan name or slug..."
                                        className="w-full bg-background border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                                    />
                                </div>

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold text-foreground outline-none cursor-pointer"
                                >
                                    <option value="all">All Status</option>
                                    <option value="active">Active Only</option>
                                    <option value="inactive">Inactive Only</option>
                                </select>
                            </div>
                        </div>

                        {loading ? (
                            <div className="py-16 text-center flex justify-center items-center gap-2 text-xs text-muted-foreground">
                                <Loader2 className="w-4 h-4 animate-spin" /> Loading plans...
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-muted text-muted-foreground uppercase border-b border-border">
                                        <tr>
                                            <th className="p-3.5">Plan & Slug</th>
                                            <th className="p-3.5">Price & Cycle</th>
                                            <th className="p-3.5">Chat Quota</th>
                                            <th className="p-3.5">Sites & Images</th>
                                            <th className="p-3.5">Custom AI</th>
                                            <th className="p-3.5">Status</th>
                                            <th className="p-3.5 text-right">Actions & Advanced</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredPlans.map((plan) => (
                                            <tr key={plan._id} className="hover:bg-muted/40 transition">
                                                <td className="p-3.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-foreground text-sm">{plan.name}</span>
                                                        {plan.isPopular && (
                                                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-bold uppercase">
                                                                Popular
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                                                        {plan.slug}
                                                    </div>
                                                </td>

                                                <td className="p-3.5 font-bold text-foreground">
                                                    {plan.currency === 'PKR' ? 'Rs ' : '$'}
                                                    {plan.priceMonthly ?? 0}
                                                    <span className="text-[11px] font-normal text-muted-foreground">
                                                        {' '}/ {plan.validityDays ?? 30}d
                                                    </span>
                                                </td>

                                                <td className="p-3.5">
                                                    {plan.isUnlimited ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                                                            <InfinityIcon className="w-3.5 h-3.5" /> Unlimited
                                                        </span>
                                                    ) : (
                                                        <span className="font-bold text-foreground">
                                                            {(plan.messageQuota ?? 0).toLocaleString()} chats
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="p-3.5 text-muted-foreground space-y-0.5">
                                                    <div>
                                                        <strong className="text-foreground">{plan.maxWebsites}</strong> sites
                                                    </div>
                                                    <div className="text-[11px]">
                                                        Img: std {plan.standardMaxImages} / custom {plan.customMaxImages}
                                                    </div>
                                                </td>

                                                <td className="p-3.5">
                                                    <span
                                                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${plan.customAllowed
                                                            ? 'bg-emerald-500/10 text-emerald-500'
                                                            : 'bg-muted text-muted-foreground'
                                                            }`}
                                                    >
                                                        {plan.customAllowed ? `Enabled (${plan.customPromptMaxChars} ch)` : 'Standard Only'}
                                                    </span>
                                                </td>

                                                <td className="p-3.5">
                                                    <span
                                                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${plan.isActive
                                                            ? 'bg-emerald-500/10 text-emerald-500'
                                                            : 'bg-red-500/10 text-red-500'
                                                            }`}
                                                    >
                                                        {plan.isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>

                                                <td className="p-3.5">
                                                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEditClick(plan)}
                                                            title="Edit Plan"
                                                            className="p-1.5 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Edit3 className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleActive(plan)}
                                                            title={plan.isActive ? 'Deactivate Plan' : 'Activate Plan'}
                                                            className="p-1.5 bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Power className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDuplicatePlan(plan)}
                                                            title="Duplicate Plan"
                                                            className="p-1.5 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Copy className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleSetPopular(plan)}
                                                            title="Toggle Popular Badge"
                                                            className="p-1.5 bg-purple-500/10 text-purple-500 hover:bg-purple-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Sparkles className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => setInspectPlan(plan)}
                                                            title="Inspect Config JSON"
                                                            className="p-1.5 bg-muted text-foreground hover:bg-muted/80 rounded-lg transition cursor-pointer"
                                                        >
                                                            <Code2 className="w-3.5 h-3.5" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeletePlan(plan)}
                                                            title="Delete Plan"
                                                            className="p-1.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition cursor-pointer"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}

                                        {filteredPlans.length === 0 && (
                                            <tr>
                                                <td colSpan="7" className="p-8 text-center text-muted-foreground">
                                                    No matching plans found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Advanced Config JSON Modal */}
                    {inspectPlan && (
                        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                            <div className="bg-card border border-border w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4">
                                <div className="flex justify-between items-center border-b border-border pb-3">
                                    <div>
                                        <h3 className="text-sm font-black text-foreground">Plan Configuration Payload</h3>
                                        <p className="text-[11px] text-muted-foreground font-mono">{inspectPlan.slug}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setInspectPlan(null)}
                                        className="p-1.5 bg-muted rounded-lg text-foreground cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <pre className="bg-background border border-border rounded-xl p-4 text-[11px] font-mono overflow-x-auto text-foreground max-h-80">
                                    {JSON.stringify(inspectPlan, null, 2)}
                                </pre>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}