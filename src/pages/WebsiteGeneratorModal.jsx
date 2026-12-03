import React, { useCallback, useEffect, useState } from 'react';
import {
    X,
    Sparkles,
    Upload,
    AlertTriangle,
    Globe,
    ExternalLink,
    Copy,
    Check,
    Loader2,
    Image as ImageIcon,
    Wand2,
    Trash2,
    Pencil,
    Plus,
    Eye
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';

const PLAN_DEFAULTS = {
    free: {
        slug: 'free',
        label: 'Free',
        maxWebsites: 0,
        maxPromptChars: 0,
        canGeneratePromptWithAI: false,
        imageUploadEnabled: false,
        minImages: 0,
        maxImages: 0
    },
    basic: {
        slug: 'basic',
        label: 'Basic',
        maxWebsites: 1,
        maxPromptChars: 500,
        canGeneratePromptWithAI: false,
        imageUploadEnabled: false,
        minImages: 0,
        maxImages: 0
    },
    silver: {
        slug: 'silver',
        label: 'Silver',
        maxWebsites: 3,
        maxPromptChars: 1000,
        canGeneratePromptWithAI: true,
        imageUploadEnabled: true,
        minImages: 3,
        maxImages: 3
    },
    golden: {
        slug: 'golden',
        label: 'Golden',
        maxWebsites: 8,
        maxPromptChars: null,
        canGeneratePromptWithAI: true,
        imageUploadEnabled: true,
        minImages: 0,
        maxImages: 10
    },
    enterprise: {
        slug: 'enterprise',
        label: 'Enterprise',
        maxWebsites: 50,
        maxPromptChars: null,
        canGeneratePromptWithAI: true,
        imageUploadEnabled: true,
        minImages: 0,
        maxImages: 10
    }
};

const BLOCKED_EXTS = new Set([
    '.txt', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv',
    '.json', '.xml', '.html', '.htm', '.js', '.jsx', '.ts', '.tsx',
    '.css', '.exe', '.sh', '.bat', '.zip', '.rar', '.7z', '.mp4', '.mp3'
]);

const ALLOWED_IMG_EXTS = new Set([
    '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.bmp', '.tiff', '.tif', '.heic', '.heif'
]);

function getExtension(filename = '') {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function CreateWebsiteButton({ onClick, className = '' }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition cursor-pointer ${className}`}
        >
            <Globe className="w-4 h-4" />
            <span>Create Website</span>
        </button>
    );
}

export default function CreateWebsiteModal({ isOpen, onClose, onCreated }) {
    const navigate = useNavigate();

    const [loadingContext, setLoadingContext] = useState(false);
    const [contextData, setContextData] = useState(null);
    const [existingWebsites, setExistingWebsites] = useState([]);

    const [title, setTitle] = useState('');
    const [prompt, setPrompt] = useState('');
    const [images, setImages] = useState([]);
    const [fileError, setFileError] = useState('');

    // Track whether user explicitly clicked "Edit Website" or "Create New"
    const [editingSite, setEditingSite] = useState(null);
    const [forceShowForm, setForceShowForm] = useState(false);

    // OK / Cancel overwrite confirmation modal state
    const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
    const [overwriteNotice, setOverwriteNotice] = useState('');

    // AI Prompt Helper state (Silver / Golden / Enterprise only)
    const [showPromptHelper, setShowPromptHelper] = useState(false);
    const [generatingPrompt, setGeneratingPrompt] = useState(false);
    const [aiHelperForm, setAiHelperForm] = useState({
        businessName: '',
        industry: '',
        audience: '',
        goal: '',
        sections: '',
        tone: 'Modern & Conversion-Focused'
    });

    const [submitting, setSubmitting] = useState(false);
    const [createdSite, setCreatedSite] = useState(null);
    const [copiedUrlKey, setCopiedUrlKey] = useState('');

    const loadBuilderContext = useCallback(async () => {
        try {
            setLoadingContext(true);
            setFileError('');
            setShowOverwriteConfirm(false);
            setOverwriteNotice('');
            setShowPromptHelper(false);

            const res = await API.get('/websites/context');
            if (res.data?.success) {
                setContextData(res.data);

                const inlineSites =
                    res.data.websites ||
                    res.data.myWebsites ||
                    (res.data.website ? [res.data.website] : null);

                if (Array.isArray(inlineSites)) {
                    setExistingWebsites(inlineSites);
                } else {
                    const endpoints = ['/websites', '/websites/my-websites'];
                    for (const ep of endpoints) {
                        try {
                            const listRes = await API.get(ep);
                            const rawList =
                                listRes.data?.websites ||
                                listRes.data?.data ||
                                (Array.isArray(listRes.data) ? listRes.data : null);
                            if (Array.isArray(rawList)) {
                                setExistingWebsites(rawList);
                                break;
                            }
                        } catch (_) {
                            // Ignore if endpoint is not registered
                        }
                    }
                }
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to load website builder details.');
        } finally {
            setLoadingContext(false);
        }
    }, []);

    useEffect(() => {
        if (isOpen) {
            setCreatedSite(null);
            setEditingSite(null);
            setForceShowForm(false);
            setTitle('');
            setPrompt('');
            setImages([]);
            setFileError('');
            setShowOverwriteConfirm(false);
            setOverwriteNotice('');
            setShowPromptHelper(false);
            loadBuilderContext();
        }
    }, [isOpen, loadBuilderContext]);

    if (!isOpen) return null;

    const rawSlug = String(contextData?.plan?.slug || 'basic').toLowerCase();
    const planSlug = rawSlug.includes('enter')
        ? 'enterprise'
        : rawSlug.includes('gold')
        ? 'golden'
        : rawSlug.includes('silv')
        ? 'silver'
        : rawSlug.includes('free')
        ? 'free'
        : 'basic';

    const basePlan = PLAN_DEFAULTS[planSlug] || PLAN_DEFAULTS.basic;
    const serverPlan = contextData?.plan || {};

    const canGeneratePromptWithAI =
        (planSlug === 'silver' || planSlug === 'golden' || planSlug === 'enterprise') &&
        (typeof serverPlan.canGeneratePromptWithAI === 'boolean'
            ? serverPlan.canGeneratePromptWithAI
            : true);

    const imageUploadEnabled =
        (planSlug === 'silver' || planSlug === 'golden' || planSlug === 'enterprise') &&
        (typeof serverPlan.imageUploadEnabled === 'boolean'
            ? serverPlan.imageUploadEnabled
            : true);

    const minImages =
        planSlug === 'silver'
            ? Math.max(3, Number(serverPlan.minImages) || 3)
            : planSlug === 'golden' || planSlug === 'enterprise'
            ? Math.max(0, Number(serverPlan.minImages) || 0)
            : 0;

    const maxImages = !imageUploadEnabled
        ? 0
        : planSlug === 'silver'
        ? Math.max(minImages, Number(serverPlan.maxImages) || 3)
        : Math.min(10, Number(serverPlan.maxImages) || 10);

    const maxChars =
        serverPlan.maxPromptChars !== undefined
            ? serverPlan.maxPromptChars
            : basePlan.maxPromptChars;

    const plan = {
        ...basePlan,
        ...serverPlan,
        canGeneratePromptWithAI,
        imageUploadEnabled,
        minImages,
        maxImages,
        maxPromptChars: maxChars
    };

    const agentSetup = contextData?.agentSetup || { hasApiKey: false, hasModel: false };
    const maxWebsitesCount = Number(contextData?.usage?.maxWebsites ?? plan.maxWebsites ?? 0);
    const websitesCreatedCount = existingWebsites.length;

    const usage = {
        websitesCreated: websitesCreatedCount,
        maxWebsites: maxWebsitesCount,
        maxImageSizeKb: contextData?.usage?.maxImageSizeKb || 60
    };

    // Hide creation form automatically once user reaches their plan website limit (unless editing)
    const isPlanLimitReached = maxWebsitesCount > 0 && websitesCreatedCount >= maxWebsitesCount;
    const shouldShowCreationForm = !isPlanLimitReached || Boolean(editingSite) || forceShowForm;

    const existingPrimarySite = existingWebsites[0] || null;
    const targetLiveUrl =
        contextData?.handleInfo?.liveUrl ||
        existingPrimarySite?.liveUrl ||
        'https://agentic-ai-website-driver.vercel.app/username';

    const hasAgentCredentials = Boolean(agentSetup.hasApiKey && agentSetup.hasModel);
    const maxSizeBytes = (usage.maxImageSizeKb || 60) * 1024;

    const handlePromptChange = (val) => {
        if (typeof maxChars === 'number' && maxChars > 0 && val.length > maxChars) {
            setPrompt(val.slice(0, maxChars));
            return;
        }
        setPrompt(val);
    };

    const handleStartEditWebsite = (site) => {
        setCreatedSite(null);
        setEditingSite(site);
        setForceShowForm(true);
        setTitle(site?.title || '');
        const initialPrompt = site?.prompt || '';
        setPrompt(
            typeof maxChars === 'number' && maxChars > 0
                ? initialPrompt.slice(0, maxChars)
                : initialPrompt
        );
        setImages([]);
        setFileError('');
        setShowPromptHelper(false);
    };

    const handleCancelEdit = () => {
        setEditingSite(null);
        setForceShowForm(false);
        setTitle('');
        setPrompt('');
        setImages([]);
        setFileError('');
    };

    const validateClientFiles = (fileList) => {
        setFileError('');
        const incoming = Array.from(fileList || []);
        if (!incoming.length) return;

        if (!imageUploadEnabled) {
            setFileError('Image upload is not available on the Basic plan.');
            return;
        }

        const nextFiles = [...images];

        for (const file of incoming) {
            const ext = getExtension(file.name);
            const mime = String(file.type || '').toLowerCase();

            if (BLOCKED_EXTS.has(ext) || mime === 'application/pdf' || mime.startsWith('text/')) {
                const msg = `"${file.name}" is not allowed. Text, PDF, and document files are blocked—upload image files only.`;
                setFileError(msg);
                toast.error(msg);
                continue;
            }

            const isImg =
                (mime.startsWith('image/') && !mime.includes('svg')) || ALLOWED_IMG_EXTS.has(ext);
            if (!isImg) {
                const msg = `"${file.name}" is not a supported image format.`;
                setFileError(msg);
                toast.error(msg);
                continue;
            }

            if (file.size > maxSizeBytes) {
                const sizeKb = (file.size / 1024).toFixed(1);
                const msg = `Image file is heavy (${sizeKb} KB). Max size is ${usage.maxImageSizeKb} KB—please upload a smaller image file.`;
                setFileError(msg);
                toast.error(msg);
                continue;
            }

            if (nextFiles.length >= maxImages) {
                const msg = `Your ${plan.label} plan allows up to ${maxImages} images.`;
                setFileError(msg);
                toast.warning(msg);
                break;
            }

            nextFiles.push(file);
        }

        setImages(nextFiles);
    };

    const handleRemoveImage = (index) => {
        setFileError('');
        setImages((prev) => prev.filter((_, i) => i !== index));
    };

    const handleGeneratePromptWithAI = async (e) => {
        e.preventDefault();
        if (!canGeneratePromptWithAI) {
            toast.error('AI prompt generation is only available on Silver and Golden plans.');
            return;
        }
        if (!aiHelperForm.businessName.trim()) {
            toast.error('Please enter Business Name for AI prompt generation.');
            return;
        }

        try {
            setGeneratingPrompt(true);
            const res = await API.post('/websites/generate-prompt', aiHelperForm);
            if (res.data?.success && res.data?.prompt) {
                handlePromptChange(res.data.prompt);
                setShowPromptHelper(false);
                toast.success('Prompt generated! You can edit it directly in the prompt box.');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to generate prompt with AI.');
        } finally {
            setGeneratingPrompt(false);
        }
    };

    const executeWebsiteCreation = async (confirmOverwrite = false) => {
        try {
            setSubmitting(true);
            setShowOverwriteConfirm(false);

            const formData = new FormData();
            if (title.trim()) formData.append('title', title.trim());
            formData.append('prompt', prompt.trim());
            formData.append('confirmOverwrite', String(confirmOverwrite));
            if (editingSite?._id) {
                formData.append('websiteId', editingSite._id);
            }

            if (imageUploadEnabled && images.length > 0) {
                images.forEach((img) => formData.append('images', img));
            }

            const res = await API.post('/websites/create', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (res.data?.success) {
                setCreatedSite(res.data.website);
                setEditingSite(null);
                setForceShowForm(false);
                setOverwriteNotice('');
                await loadBuilderContext();
                toast.success(
                    res.data.overwritten
                        ? 'Website updated and live URL is active!'
                        : 'Website generated and live URL is ready!'
                );
                onCreated?.(res.data.website);
            }
        } catch (err) {
            const data = err.response?.data;
            if (
                data?.code === 'OVERWRITE_CONFIRMATION_REQUIRED' ||
                (data?.code === 'WEBSITE_LIMIT_REACHED' && data?.requiresConfirmation)
            ) {
                setOverwriteNotice(data?.message || '');
                setShowOverwriteConfirm(true);
                return;
            }
            toast.error(data?.message || 'Could not generate website.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setFileError('');

        if (!hasAgentCredentials) {
            toast.error('API key aur model missing hai. Pehle AI Agent Generator se agent setup karein.');
            return;
        }

        if (!prompt.trim()) {
            toast.error('Please enter a prompt to generate your website.');
            return;
        }

        if (typeof maxChars === 'number' && maxChars > 0 && prompt.trim().length > maxChars) {
            const msg = `Prompt cannot exceed ${maxChars} characters on ${plan.label} plan.`;
            setFileError(msg);
            toast.error(msg);
            return;
        }

        if (imageUploadEnabled) {
            const hasExistingImages = Boolean(editingSite?.imagesCount > 0 || editingSite?.images?.length > 0);
            if (minImages > 0 && images.length < minImages && !hasExistingImages) {
                const msg = `Please upload at least ${minImages} images for the ${plan.label} plan.`;
                setFileError(msg);
                toast.error(msg);
                return;
            }
            if (maxImages > 0 && images.length > maxImages) {
                const msg = `Maximum ${maxImages} images allowed on the ${plan.label} plan.`;
                setFileError(msg);
                toast.error(msg);
                return;
            }
        }

        // If editing an existing site directly via "Edit Website", confirm or proceed cleanly
        if (editingSite) {
            await executeWebsiteCreation(true);
            return;
        }

        if (existingPrimarySite) {
            setOverwriteNotice('');
            setShowOverwriteConfirm(true);
            return;
        }

        await executeWebsiteCreation(false);
    };

    const handleCopyUrl = (url, key = 'main') => {
        if (!url) return;
        navigator.clipboard?.writeText(url);
        setCopiedUrlKey(key);
        toast.success('Live URL copied!');
        setTimeout(() => setCopiedUrlKey(''), 2000);
    };

    return (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-card border border-border w-full max-w-2xl rounded-2xl p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto text-foreground">
                {/* Modal Header */}
                <div className="flex items-center justify-between border-b border-border pb-3.5">
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-black">
                                {editingSite ? 'Edit Website' : 'Website Builder'}
                            </h2>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-sky-500/15 text-sky-500">
                                {plan.label} Plan
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Live URL: <span className="font-mono text-sky-500">{targetLiveUrl}</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {loadingContext ? (
                    <div className="py-14 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-5 h-5 animate-spin text-sky-500" />
                        <span>Checking plan settings and your websites...</span>
                    </div>
                ) : !hasAgentCredentials ? (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-5 space-y-4">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                            <div className="space-y-1 text-xs">
                                <h3 className="font-extrabold text-red-500 text-sm">
                                    Agent API Key & Model Required
                                </h3>
                                <p className="text-foreground/90 leading-relaxed">
                                    Aapki API key ya model configure nahi hai. Pehle{' '}
                                    <strong>AI Agent Generator</strong> mein apni API key aur model set kar ke agent create karein, phir website create karein.
                                </p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl bg-muted text-xs font-bold cursor-pointer"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    navigate('/dashboard/generator');
                                }}
                                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer"
                            >
                                Go to AI Agent Generator
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-5 text-xs">
                        {/* Live URL & Dynamic Plan Usage Strip */}
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-muted/50 border border-border text-[11px]">
                            <span>
                                Live URL: <strong className="font-mono text-sky-400">{targetLiveUrl}</strong>
                            </span>
                            <span>
                                Websites:{' '}
                                <strong className="text-sky-400">
                                    {usage.websitesCreated} / {usage.maxWebsites}
                                </strong>{' '}
                                · Model: <strong className="text-sky-400">{agentSetup.model}</strong>
                            </span>
                        </div>

                        {/* Latest Created/Updated Banner */}
                        {createdSite && (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                                            {createdSite.overwritten
                                                ? `Live & Updated (v${createdSite.version || 1})`
                                                : 'Live & Published'}
                                        </span>
                                        <h3 className="text-sm font-black pt-1">{createdSite.title}</h3>
                                    </div>
                                    <a
                                        href={createdSite.liveUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center gap-1.5"
                                    >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Live Preview</span>
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                </div>

                                <div className="flex items-center gap-2 bg-background border border-border rounded-xl p-2 text-xs">
                                    <input
                                        type="text"
                                        readOnly
                                        value={createdSite.liveUrl}
                                        className="flex-1 bg-transparent outline-none font-mono text-sky-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleCopyUrl(createdSite.liveUrl, 'created')}
                                        className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 font-bold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        {copiedUrlKey === 'created' ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                                        ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                        )}
                                        <span>{copiedUrlKey === 'created' ? 'Copied' : 'Copy'}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Created Websites / Templates View inside Modal */}
                        {existingWebsites.length > 0 && (
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                                        Your Generated Websites ({existingWebsites.length}/{usage.maxWebsites})
                                    </h3>
                                    {isPlanLimitReached && !editingSite && (
                                        <span className="text-[11px] font-bold text-amber-400">
                                            Plan website limit reached ({usage.websitesCreated}/{usage.maxWebsites})
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-2.5">
                                    {existingWebsites.map((site, index) => {
                                        const hasLiveLink = Boolean(
                                            site?.liveUrl &&
                                                (site?.status === 'published' || site?.isPublished !== false)
                                        );
                                        const isCurrentlyEditing = editingSite?._id === site._id;

                                        return (
                                            <div
                                                key={site._id || `${site.slug}-${index}`}
                                                className={`rounded-2xl border p-4 space-y-3 transition ${
                                                    isCurrentlyEditing
                                                        ? 'border-sky-500 bg-sky-500/5'
                                                        : 'border-border bg-background/70'
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <div className="space-y-1 min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h4 className="text-sm font-black truncate">
                                                                {site.title || 'AI Landing Page'}
                                                            </h4>
                                                            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-500/15 text-emerald-400">
                                                                {hasLiveLink ? 'Live' : 'Draft'}
                                                            </span>
                                                            {site.version && (
                                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                                                                    v{site.version}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {site.prompt && (
                                                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                                                                {site.prompt}
                                                            </p>
                                                        )}

                                                        {site.liveUrl && (
                                                            <div className="flex items-center gap-1.5 pt-0.5">
                                                                <span className="font-mono text-[11px] text-sky-400 truncate">
                                                                    {site.liveUrl}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleCopyUrl(
                                                                            site.liveUrl,
                                                                            site._id || `site-${index}`
                                                                        )
                                                                    }
                                                                    className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                                                                    title="Copy Live URL"
                                                                >
                                                                    {copiedUrlKey ===
                                                                    (site._id || `site-${index}`) ? (
                                                                        <Check className="w-3 h-3 text-emerald-500" />
                                                                    ) : (
                                                                        <Copy className="w-3 h-3" />
                                                                    )}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Actions: Edit Website + Live Preview (when live link is active) */}
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStartEditWebsite(site)}
                                                            className="px-3 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5 text-sky-400" />
                                                            <span>Edit Website</span>
                                                        </button>

                                                        {hasLiveLink && (
                                                            <a
                                                                href={site.liveUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center gap-1.5"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                                <span>Live Preview</span>
                                                                <ExternalLink className="w-3 h-3" />
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* When plan limit is reached and not editing, hide creation form & show clear notice */}
                        {!shouldShowCreationForm ? (
                            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="space-y-0.5 text-[11px]">
                                    <p className="font-extrabold text-amber-300">
                                        {plan.label} Plan Website Quota Complete ({usage.websitesCreated}/{usage.maxWebsites})
                                    </p>
                                    <p className="text-muted-foreground">
                                        Apni mojooda website ko update karne ke liye upar <strong>Edit Website</strong> par click karein, ya live site dekhne ke liye <strong>Live Preview</strong> kholein.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 font-bold cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>
                        ) : (
                            /* Website Creation / Edit Form */
                            <form onSubmit={handleFormSubmit} className="space-y-4 pt-1 border-t border-border">
                                {editingSite && (
                                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-[11px]">
                                        <span>
                                            Editing: <strong className="text-sky-400">{editingSite.title}</strong> (Live URL{' '}
                                            <span className="font-mono">{editingSite.liveUrl || targetLiveUrl}</span> will be updated)
                                        </span>
                                        {isPlanLimitReached && (
                                            <button
                                                type="button"
                                                onClick={handleCancelEdit}
                                                className="text-sky-400 hover:underline font-bold cursor-pointer"
                                            >
                                                Cancel Edit
                                            </button>
                                        )}
                                    </div>
                                )}

                                {!editingSite && existingPrimarySite && (
                                    <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
                                        Aapki pehli website already{' '}
                                        <strong>{existingPrimarySite.liveUrl || targetLiveUrl}</strong> par active hai. Dobara create karne par naya URL nahi banega, balkay wahi URL is nayi website ko assign hoga.
                                    </div>
                                )}

                                <div>
                                    <label className="block font-bold mb-1">Website Title (Optional)</label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="e.g. Apex Dental Care or Smart Store"
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-500"
                                    />
                                </div>

                                {/* 1. Website Prompt + AI Generate Helper (Silver & Golden Only) + Plan Char Limit */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <label className="font-bold">1. Website Prompt *</label>
                                        <div className="flex items-center gap-3">
                                            {canGeneratePromptWithAI && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPromptHelper((prev) => !prev)}
                                                    className="text-sky-400 hover:text-sky-300 font-bold inline-flex items-center gap-1 cursor-pointer underline underline-offset-2"
                                                >
                                                    <Wand2 className="w-3.5 h-3.5" />
                                                    <span>Generate Prompt with AI</span>
                                                </button>
                                            )}
                                            <span className="text-[11px] text-muted-foreground font-semibold">
                                                {typeof maxChars === 'number' && maxChars > 0
                                                    ? `${prompt.length} / ${maxChars} chars`
                                                    : `${prompt.length} chars (Unlimited)`}
                                            </span>
                                        </div>
                                    </div>

                                    {canGeneratePromptWithAI && showPromptHelper && (
                                        <div className="bg-sky-500/5 border border-sky-500/25 rounded-xl p-3.5 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="font-extrabold text-sky-400 flex items-center gap-1.5">
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                    AI Prompt & Content Builder ({plan.label} Plan)
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPromptHelper(false)}
                                                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <input
                                                    type="text"
                                                    value={aiHelperForm.businessName}
                                                    onChange={(e) =>
                                                        setAiHelperForm({
                                                            ...aiHelperForm,
                                                            businessName: e.target.value
                                                        })
                                                    }
                                                    placeholder="Business Name *"
                                                    className="bg-background border border-border rounded-lg px-3 py-2 text-xs outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={aiHelperForm.industry}
                                                    onChange={(e) =>
                                                        setAiHelperForm({
                                                            ...aiHelperForm,
                                                            industry: e.target.value
                                                        })
                                                    }
                                                    placeholder="Industry (e.g. Clinic, SaaS, Cafe)"
                                                    className="bg-background border border-border rounded-lg px-3 py-2 text-xs outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={aiHelperForm.audience}
                                                    onChange={(e) =>
                                                        setAiHelperForm({
                                                            ...aiHelperForm,
                                                            audience: e.target.value
                                                        })
                                                    }
                                                    placeholder="Target Audience"
                                                    className="bg-background border border-border rounded-lg px-3 py-2 text-xs outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={aiHelperForm.goal}
                                                    onChange={(e) =>
                                                        setAiHelperForm({ ...aiHelperForm, goal: e.target.value })
                                                    }
                                                    placeholder="Goal (Leads, Bookings, Sales)"
                                                    className="bg-background border border-border rounded-lg px-3 py-2 text-xs outline-none"
                                                />
                                            </div>

                                            <input
                                                type="text"
                                                value={aiHelperForm.sections}
                                                onChange={(e) =>
                                                    setAiHelperForm({ ...aiHelperForm, sections: e.target.value })
                                                }
                                                placeholder="Sections & features (Hero, Catalog from DB, Testimonials, Contact)"
                                                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs outline-none"
                                            />

                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    disabled={generatingPrompt}
                                                    onClick={handleGeneratePromptWithAI}
                                                    className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                                                >
                                                    {generatingPrompt ? (
                                                        <>
                                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                            <span>Generating...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Sparkles className="w-3.5 h-3.5" />
                                                            <span>Fill Prompt Box</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <textarea
                                        rows={5}
                                        required
                                        maxLength={typeof maxChars === 'number' && maxChars > 0 ? maxChars : undefined}
                                        value={prompt}
                                        onChange={(e) => handlePromptChange(e.target.value)}
                                        placeholder="Describe layout sections, colors, and how your database/sheets items should appear..."
                                        className="w-full bg-background border border-border rounded-xl p-3.5 text-xs outline-none focus:ring-2 focus:ring-sky-500 resize-y"
                                    />
                                </div>

                                {/* 2. Images Upload (Basic: None | Silver: Min 3 | Golden: Up to 10) */}
                                {imageUploadEnabled && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="font-bold">2. Images Upload</label>
                                            <span className="text-[11px] text-muted-foreground">
                                                {minImages > 0
                                                    ? `Min ${minImages} – Max ${maxImages} images (Max ${usage.maxImageSizeKb} KB each)`
                                                    : `Up to ${maxImages} images (Max ${usage.maxImageSizeKb} KB each)`}
                                            </span>
                                        </div>

                                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-sky-500 rounded-xl p-4 cursor-pointer transition bg-background/60">
                                            <Upload className="w-5 h-5 text-sky-500 mb-1" />
                                            <span className="font-semibold">
                                                Click to select images ({images.length}/{maxImages}
                                                {minImages > 0 ? `, min ${minImages}` : ''})
                                            </span>
                                            <span className="text-[11px] text-muted-foreground mt-0.5">
                                                Images only (WEBP, AVIF, PNG, JPG...) — No PDF/Text, max{' '}
                                                {usage.maxImageSizeKb} KB each
                                            </span>
                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*,.webp,.avif"
                                                onChange={(e) => {
                                                    validateClientFiles(e.target.files);
                                                    e.target.value = '';
                                                }}
                                                className="hidden"
                                            />
                                        </label>

                                        {images.length > 0 && (
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                                                {images.map((file, idx) => (
                                                    <div
                                                        key={`${file.name}-${idx}`}
                                                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-muted/50 border border-border"
                                                    >
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <ImageIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                                            <span className="truncate text-[11px] font-medium">
                                                                {file.name}
                                                            </span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveImage(idx)}
                                                            className="text-red-400 hover:text-red-300 cursor-pointer shrink-0"
                                                            title="Remove"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {fileError && (
                                            <p className="text-red-400 font-semibold text-[11px]">{fileError}</p>
                                        )}
                                    </div>
                                )}

                                {!imageUploadEnabled && fileError && (
                                    <p className="text-red-400 font-semibold text-[11px]">{fileError}</p>
                                )}

                                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={editingSite && isPlanLimitReached ? handleCancelEdit : onClose}
                                        className="px-4 py-2.5 rounded-xl bg-muted hover:bg-muted/80 font-bold cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span>
                                                    {editingSite ? 'Updating Website...' : 'Generating Website...'}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <Globe className="w-4 h-4" />
                                                <span>{editingSite ? 'Update Website' : 'Create Website'}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* OK / Cancel Overwrite Confirmation Dialog */}
                {showOverwriteConfirm && !submitting && (
                    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[60] p-4">
                        <div className="bg-card border border-border max-w-md w-full rounded-2xl p-5 shadow-2xl space-y-4 text-xs">
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                <div className="space-y-1.5">
                                    <h3 className="text-sm font-black">URL Assignment Confirmation</h3>
                                    {overwriteNotice && (
                                        <p className="text-amber-300 leading-relaxed">{overwriteNotice}</p>
                                    )}
                                    <p className="text-muted-foreground leading-relaxed">
                                        Aapki pehli website ka URL{' '}
                                        <strong className="font-mono text-sky-400">
                                            {existingPrimarySite?.liveUrl || targetLiveUrl}
                                        </strong>{' '}
                                        is nayi website ko deya ja raha hai. Kya aap is URL ko update karna chahte hain?
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowOverwriteConfirm(false);
                                        setOverwriteNotice('');
                                    }}
                                    className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 font-bold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => executeWebsiteCreation(true)}
                                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold cursor-pointer"
                                >
                                    OK
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}