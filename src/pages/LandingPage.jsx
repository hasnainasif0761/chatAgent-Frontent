import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Bot, ArrowRight, ShieldCheck, Database,
    MessageSquare, Check, Sun, Moon,
    ChevronDown, ChevronLeft, ChevronRight, Cpu, Activity,
    PhoneCall, FileText, Play, Volume2, Layers,
    Lock, CheckCircle2, ArrowUpRight,
    Server, Copy, RefreshCw, Crown, Sparkles, Clock, Calendar
} from 'lucide-react';
import API from '../services/api';

const CURRENCY_OPTIONS = [
    { code: 'USD', label: 'USD ($)', locale: 'en-US', rateFromUsd: 1 },
    { code: 'AED', label: 'AED (د.إ) — Dubai/UAE', locale: 'en-AE', rateFromUsd: 3.67 },
    { code: 'INR', label: 'INR (₹) — India', locale: 'en-IN', rateFromUsd: 84.5 },
    { code: 'PKR', label: 'PKR (Rs) — Pakistan', locale: 'en-PK', rateFromUsd: 278.5 },
    { code: 'SAR', label: 'SAR (﷼) — Saudi Arabia', locale: 'en-SA', rateFromUsd: 3.75 },
    { code: 'GBP', label: 'GBP (£) — UK', locale: 'en-GB', rateFromUsd: 0.79 },
    { code: 'EUR', label: 'EUR (€) — Europe', locale: 'de-DE', rateFromUsd: 0.92 }
];

const FALLBACK_LANDING_PLANS = [
    {
        _id: 'fb-free',
        slug: 'free',
        name: 'Free Plan',
        tag: 'Trial Tier',
        priceMonthly: 0,
        currency: 'USD',
        billingLabel: '/ trial',
        description: 'Ideal for testing live DB sync',
        isPopular: false,
        features: [
            '15 Messages Trial Limit',
            'Standard Database Sync',
            'Chat & Form Widget',
            'Community Support'
        ]
    },
    {
        _id: 'fb-basic',
        slug: 'basic',
        name: 'Basic Plan',
        tag: 'Starter Tier',
        priceMonthly: 29,
        currency: 'USD',
        billingLabel: '/ quota',
        description: 'For growing small businesses',
        isPopular: false,
        features: [
            '500 Messages Quota',
            'Message-Quota Tracking',
            'SQL & Google Sheets Sync',
            'Priority API Routing'
        ]
    },
    {
        _id: 'fb-silver',
        slug: 'silver',
        name: 'Silver Plan',
        tag: 'Pro Tier',
        priceMonthly: 79,
        currency: 'USD',
        billingLabel: '/ high quota',
        description: 'Best for high-traffic web portals',
        isPopular: true,
        features: [
            '3,000 Messages Quota',
            'Voice Call + Chat + Form',
            'Visitor Location Analytics',
            'Payment Ledger & Slip Proof'
        ]
    },
    {
        _id: 'fb-golden',
        slug: 'golden',
        name: 'Golden Plan',
        tag: 'Unlimited Tier',
        priceMonthly: 149,
        currency: 'USD',
        billingLabel: '/ month',
        description: 'Full enterprise scale & SLA',
        isPopular: false,
        features: [
            'Unlimited Messages',
            'Month-Wise Subscription',
            'Unlimited SQL & Sheet Nodes',
            'Dedicated 24/7 Support'
        ]
    }
];

const DB_SETUP_NODES = [
    {
        id: 'backend_db',
        name: 'backend_db',
        hash: '6b1153ce605021e63af4d35b',
        tables: '3/3 tables',
        cols: '12 cols selected',
        time: '12/3/2026, 4:34:38 PM',
        status: 'Active User Profile',
        columnsPreview: ['users.id', 'users.email', 'orders.total', 'orders.status']
    },
    {
        id: 'Ad',
        name: 'Ad',
        hash: '6b11519b605021e63af4d279',
        tables: '1/1 tables',
        cols: '3 cols selected',
        time: '12/3/2026, 4:25:15 PM',
        status: 'Active User Profile',
        columnsPreview: ['campaigns.title', 'campaigns.budget', 'campaigns.roi']
    },
    {
        id: 'GoogleSheet_13nuKPj6',
        name: 'GoogleSheet_13nuKPj6',
        hash: '6b11518c605021e63af4d26f',
        tables: '3/3 tables',
        cols: '10 cols selected',
        time: '12/3/2026, 4:25:00 PM',
        status: 'Active User Profile',
        columnsPreview: ['Sheet1.sku', 'Sheet1.price', 'Sheet1.stock', 'Sheet2.faq']
    }
];

const AGENT_METRICS_POINTS = [
    {
        label: 'Security & Isolation',
        value: 'Active & Secure',
        detail: 'Per-tenant encrypted API vault & isolated MongoDB telemetry logs.'
    },
    {
        label: 'Carry-Over Quota',
        value: '57 / 1000 Msgs',
        detail: 'Base 500 messages + 500 carry-over rollover credits automatically pooled.'
    },
    {
        label: 'One-Line CDN Widget',
        value: 'widget.js Ready',
        detail: 'Drop a single async script tag with data-agent-id into any HTML or React app.'
    }
];

const BILLING_TIERS_SHOWCASE = [
    {
        id: 'free',
        name: 'Free Plan',
        price: '$0',
        cycle: '/ 30 days',
        quota: '15 chats',
        rollover: null,
        cta: 'Free Disabled',
        disabled: true
    },
    {
        id: 'basic',
        name: 'Basic Plan',
        price: '$29',
        cycle: '/ 30 days',
        quota: '500 chats',
        rollover: 'Rollover (+1000): 1500 total chats',
        cta: 'Resubscribe',
        current: true
    },
    {
        id: 'silver',
        name: 'Silver Plan',
        price: '$79',
        cycle: '/ 30 days',
        quota: '3000 chats',
        rollover: 'Rollover (+1000): 4000 total chats',
        cta: 'Upgrade',
        current: false
    },
    {
        id: 'golden',
        name: 'Golden Plan',
        price: '$149',
        cycle: '/ 30 days',
        quota: 'Unlimited',
        rollover: 'Validity Granted: 30 days',
        cta: 'Upgrade',
        current: false
    }
];

export default function LandingPage() {
    const navigate = useNavigate();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);
    const [activeWidgetTab, setActiveWidgetTab] = useState('chat');
    const [demoMessages, setDemoMessages] = useState([
        { sender: 'ai', text: 'Hello! How can I help you today? I am synced with your live SQL & Sheets database.' }
    ]);
    const [demoInput, setDemoInput] = useState('');
    const [isCallActive, setIsCallActive] = useState(false);
    const [landingPlans, setLandingPlans] = useState(FALLBACK_LANDING_PLANS);
    const [selectedCurrency, setSelectedCurrency] = useState(() => localStorage.getItem('preferred_currency') || '');
    const [detectedCountry, setDetectedCountry] = useState('');

    // Interactive state for the 3 custom-built 3D UI Models
    const [activeDbIdx, setActiveDbIdx] = useState(0);
    const [activeAgentPointIdx, setActiveAgentPointIdx] = useState(1);
    const [copiedCdn, setCopiedCdn] = useState(false);
    const [activeBillingTierIdx, setActiveBillingTierIdx] = useState(1);

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    useEffect(() => {
        let mounted = true;
        const loadDynamicPlans = async () => {
            try {
                const queryParam = selectedCurrency ? `?currency=${encodeURIComponent(selectedCurrency)}` : '';
                const res = await API.get(`admin/plans${queryParam}`);
                const rawList = Array.isArray(res.data?.plans)
                    ? res.data.plans
                    : Array.isArray(res.data)
                    ? res.data
                    : [];

                if (mounted && res.data?.detectedCountry) {
                    setDetectedCountry(res.data.detectedCountry);
                }
                if (mounted && res.data?.currency && !selectedCurrency) {
                    setSelectedCurrency(res.data.currency);
                }

                const activePlans = rawList.filter((p) => p && p.isActive !== false);
                if (mounted && activePlans.length > 0) {
                    setLandingPlans(
                        activePlans.map((p, idx) => ({
                            _id: p._id || p.slug || `plan-${idx}`,
                            slug: p.slug || `plan-${idx}`,
                            name: p.name || `Plan ${idx + 1}`,
                            tag: p.tag || (p.isPopular ? 'Popular Tier' : 'Plan Tier'),
                            priceMonthly: Number(p.priceMonthly ?? p.price ?? 0),
                            currency: p.currency || 'USD',
                            displayCurrency: p.displayCurrency || selectedCurrency || p.currency || 'USD',
                            displayPrice: p.displayPrice,
                            formattedPrice: p.formattedPrice,
                            billingLabel: p.billingLabel || (p.days ? `/ ${p.days} days` : '/ month'),
                            description: p.description || 'Flexible AI workspace tier.',
                            isPopular: Boolean(p.isPopular),
                            features:
                                Array.isArray(p.features) && p.features.length > 0
                                    ? p.features
                                    : [
                                          `Up to ${p.maxWebsites ?? 1} websites`,
                                          `Standard images: ${p.standardMaxImages ?? 2}`,
                                          p.customAllowed
                                              ? `Custom prompts (${p.customPromptMaxChars ?? 500} chars)`
                                              : 'Standard generation mode'
                                      ]
                        }))
                    );
                }
            } catch (_) {
                // Keep fallback plans if endpoint is not yet reachable
            }
        };
        loadDynamicPlans();
        return () => {
            mounted = false;
        };
    }, [selectedCurrency]);

    const handleDemoSend = (e) => {
        e.preventDefault();
        if (!demoInput.trim()) return;
        const userMsg = demoInput;
        setDemoMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
        setDemoInput('');

        setTimeout(() => {
            setDemoMessages((prev) => [
                ...prev,
                {
                    sender: 'ai',
                    text: `Queried live database for "${userMsg}". Found 5 matching records in salary_sheet.xlsx with 42ms latency.`
                }
            ]);
        }, 600);
    };

    const handleCopyCdn = () => {
        const snippet = `<script src="https://agentic-ai-website-driver.vercel.app/widget.js" data-agent-id="6ae5dda5953dd16e990e6b9"></script>`;
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(snippet).catch(() => {});
        }
        setCopiedCdn(true);
        setTimeout(() => setCopiedCdn(false), 2000);
    };

    const handleCurrencySelect = (e) => {
        const nextCur = e.target.value;
        setSelectedCurrency(nextCur);
        if (nextCur) {
            localStorage.setItem('preferred_currency', nextCur);
        } else {
            localStorage.removeItem('preferred_currency');
        }
    };

    const formatMoney = (plan) => {
        const activeCur = selectedCurrency || plan.displayCurrency || plan.currency || 'USD';
        const baseAmount = Number(plan.priceMonthly) || 0;
        const baseCur = String(plan.currency || 'USD').toUpperCase();

        if (!selectedCurrency && plan.formattedPrice) {
            return plan.formattedPrice;
        }

        const opt = CURRENCY_OPTIONS.find((c) => c.code === activeCur) || CURRENCY_OPTIONS[0];
        if (baseAmount === 0) {
            return new Intl.NumberFormat(opt.locale, {
                style: 'currency',
                currency: opt.code,
                maximumFractionDigits: 0
            }).format(0);
        }

        const baseOpt = CURRENCY_OPTIONS.find((c) => c.code === baseCur) || CURRENCY_OPTIONS[0];
        const usdVal = baseCur === 'USD' ? baseAmount : baseAmount / baseOpt.rateFromUsd;
        const converted = Math.round(usdVal * opt.rateFromUsd);

        return new Intl.NumberFormat(opt.locale, {
            style: 'currency',
            currency: opt.code,
            maximumFractionDigits: 0
        }).format(converted);
    };

    const faqs = [
        {
            q: 'How does NWeb Console connect to my live SQL & Google Sheets?',
            a: 'Our autonomous connector links directly with Supabase, PostgreSQL, MySQL, and Google Sheets via encrypted read-only tunnels. Every row update is indexed immediately so your AI agent answers with 100% live operational accuracy.'
        },
        {
            q: 'How does the 3-in-1 Omni-Channel Widget (Chat, Voice Call & Form) work?',
            a: 'With a single embed script, your website visitors can switch seamlessly between instant AI text chat, low-latency AI voice calls, or structured lead-capture forms—all synced to your tenant dashboard.'
        },
        {
            q: 'How are tenant workspaces and visitor sessions isolated?',
            a: 'Each business account runs inside a strictly isolated multi-tenant architecture. Visitor IP routing, session duration, and message logs are separated per unique Agent ID in MongoDB.'
        },
        {
            q: 'Can I upgrade plans and upload manual payment proofs?',
            a: 'Yes. Businesses can start on the Free Trial (15 messages) and upgrade anytime to active tiers by uploading payment slips, which are verified and logged in our permanent audit ledger.'
        }
    ];

    const activeCurrencyCode = selectedCurrency || 'USD';
    const currentDbNode = DB_SETUP_NODES[activeDbIdx];
    const currentAgentPoint = AGENT_METRICS_POINTS[activeAgentPointIdx];
    const currentBillingTier = BILLING_TIERS_SHOWCASE[activeBillingTierIdx];

    return (
        <div
            style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
            className="min-h-screen bg-background text-foreground selection:bg-cyan-500/20 flex flex-col transition-colors duration-300 overflow-x-hidden"
        >
            <style>{`
                .font-mono-code { font-family: 'JetBrains Mono', monospace; }
                .perspective-container { perspective: 1600px; }
                .card-3d-dashboard {
                    transform: rotateY(6deg) rotateX(3deg);
                    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.6s ease;
                }
                .card-3d-dashboard:hover {
                    transform: rotateY(0deg) rotateX(0deg) translateY(-4px);
                }
                .card-3d-chatbot {
                    transform: rotateY(-12deg) rotateX(4deg) translateZ(30px);
                    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.6s ease;
                }
                .card-3d-chatbot:hover {
                    transform: rotateY(0deg) rotateX(0deg) translateZ(45px) scale(1.02);
                }
                .model-3d-left {
                    transform: rotateY(10deg) rotateX(3deg);
                    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.6s ease;
                }
                .model-3d-left:hover {
                    transform: rotateY(2deg) rotateX(1deg) translateY(-4px);
                }
                .model-3d-right {
                    transform: rotateY(-10deg) rotateX(3deg);
                    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.6s ease;
                }
                .model-3d-right:hover {
                    transform: rotateY(-2deg) rotateX(1deg) translateY(-4px);
                }
                @keyframes orbitSpin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                .orbit-ring {
                    animation: orbitSpin 20s linear infinite;
                }
                @media (max-width: 1024px) {
                    .card-3d-dashboard, .card-3d-chatbot, .model-3d-left, .model-3d-right { transform: none !important; }
                }
            `}</style>

            {/* Responsive Top Navigation Bar (Fixed Logo Scaling & Overflow) */}
            <header className="border-b border-border/70 sticky top-0 bg-background/85 backdrop-blur-xl z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
                    <div
                        className="flex items-center gap-2.5 sm:gap-3.5 cursor-pointer group min-w-0 shrink"
                        onClick={() => navigate('/')}
                    >
                        <div className="relative w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-xl sm:rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/25 group-hover:scale-105 transition">
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                                <path d="M2 17l10 5 10-5" />
                                <path d="M2 12l10 5 10-5" />
                            </svg>
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400 border-2 border-background"></span>
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <span className="font-extrabold text-sm sm:text-lg tracking-tight text-foreground truncate">
                                    NWeb Console
                                </span>
                                <span className="hidden xs:inline-block sm:inline-block font-mono-code text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-cyan-400 border border-blue-500/20 shrink-0">
                                    AI CORE
                                </span>
                            </div>
                            <span className="hidden sm:block text-[11px] font-semibold text-muted-foreground tracking-wide truncate">
                                Autonomous Agent Infrastructure
                            </span>
                        </div>
                    </div>

                    <nav className="hidden lg:flex items-center gap-7 text-[13px] font-semibold text-muted-foreground shrink-0">
                        <a href="#showcase" className="hover:text-foreground transition">Live Platform</a>
                        <a href="#module-recent-setups" className="hover:text-foreground transition">Console Modules</a>
                        <a href="#workflow" className="hover:text-foreground transition">How It Works</a>
                        <a href="#features" className="hover:text-foreground transition">Capabilities</a>
                        <a href="#pricing" className="hover:text-foreground transition">Pricing</a>
                        <a href="#faqs" className="hover:text-foreground transition">FAQs</a>
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <button
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-card hover:bg-muted border border-border text-xs font-bold flex items-center gap-2 text-foreground transition shadow-xs cursor-pointer shrink-0"
                            aria-label="Toggle color theme"
                        >
                            {isDarkMode ? (
                                <>
                                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span className="hidden md:inline">Light</span>
                                </>
                            ) : (
                                <>
                                    <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
                                    <span className="hidden md:inline">Dark</span>
                                </>
                            )}
                        </button>

                        <button
                            onClick={() => navigate('/authentication')}
                            className="hidden sm:inline-flex px-3.5 py-2 text-[13px] font-bold text-muted-foreground hover:text-foreground transition cursor-pointer shrink-0"
                        >
                            Sign In
                        </button>
                        <button
                            onClick={() => navigate('/authentication')}
                            className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:opacity-95 text-white font-bold rounded-xl text-xs sm:text-[13px] transition shadow-lg shadow-blue-600/25 flex items-center gap-1.5 sm:gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                            <span>Get Started</span>
                            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative pt-16 pb-24 lg:pt-24 lg:pb-32 px-6">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-tr from-blue-500/12 via-cyan-400/12 to-indigo-500/12 rounded-full blur-3xl pointer-events-none -z-10"></div>

                <div className="max-w-7xl mx-auto">
                    <div className="text-center max-w-4xl mx-auto space-y-6">
                        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-bold text-blue-600 dark:text-cyan-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                            <span>Enterprise Multi-Tier Voice, Chat & SQL Agent Engine</span>
                        </div>

                        <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight text-foreground leading-[1.08]">
                            Deploy <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 bg-clip-text text-transparent">Autonomous AI Agents</span> Synced to Live Databases
                        </h1>

                        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium">
                            Connect Supabase, SQL databases, and Google Sheets in seconds. Launch 24/7 AI chat & voice agents with isolated visitor telemetry and real-time analytics.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
                            <button
                                onClick={() => navigate('/authentication')}
                                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-sm transition shadow-xl shadow-blue-600/25 flex items-center justify-center gap-2.5 cursor-pointer group"
                            >
                                <span>Start Free Trial — 15 Messages</span>
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                            </button>
                            <a
                                href="#showcase"
                                className="w-full sm:w-auto px-8 py-4 bg-card hover:bg-muted text-foreground border border-border font-bold rounded-2xl text-sm transition shadow-xs flex items-center justify-center gap-2.5 cursor-pointer"
                            >
                                <Play className="w-4 h-4 text-blue-600 fill-blue-600" />
                                <span>Test Live 3D Agent</span>
                            </a>
                        </div>

                        <div className="pt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-semibold text-muted-foreground">
                            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Sub-50ms DB Retrieval</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Multi-Tenant Isolation</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Voice + Chat + Form Widget</span>
                        </div>
                    </div>

                    {/* 3D Interactive Showcase */}
                    <div id="showcase" className="mt-16 lg:mt-20 perspective-container relative">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                            <div className="lg:col-span-8 card-3d-dashboard bg-card border border-border/90 rounded-3xl shadow-2xl overflow-hidden">
                                <div className="px-5 py-3.5 bg-muted/60 border-b border-border flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                                        <span className="w-3 h-3 rounded-full bg-amber-400"></span>
                                        <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                                        <span className="font-mono-code text-[11px] text-muted-foreground ml-3 bg-background px-3 py-1 rounded-lg border border-border">
                                            console.nweb.ai/dashboard/overview
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                        Live DB Synced
                                    </span>
                                </div>

                                <div className="p-5 sm:p-6 bg-background/60 space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h3 className="text-lg font-extrabold text-foreground">Welcome Back, Ahmed</h3>
                                            <p className="text-xs text-muted-foreground">Real-time enterprise metrics, active sessions & data monitoring from database</p>
                                        </div>
                                        <span className="px-3 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-cyan-400 text-xs font-bold">
                                            Average Chat Time: 1.3 mins
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Sources</span>
                                            <div className="text-lg font-black text-foreground mt-1">1</div>
                                            <span className="text-[10px] text-muted-foreground">SQL / Sheets</span>
                                        </div>
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Tables</span>
                                            <div className="text-lg font-black text-foreground mt-1">1</div>
                                            <span className="text-[10px] text-muted-foreground">Synced Instances</span>
                                        </div>
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Processed</span>
                                            <div className="text-lg font-black text-foreground mt-1">5</div>
                                            <span className="text-[10px] text-muted-foreground">Total Rows</span>
                                        </div>
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Active Source</span>
                                            <div className="text-xs font-extrabold text-emerald-500 mt-1.5 truncate">salary sheet.x...</div>
                                            <span className="text-[10px] text-muted-foreground">Primary Context</span>
                                        </div>
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Avg Duration</span>
                                            <div className="text-lg font-black text-foreground mt-1">1.3m</div>
                                            <span className="text-[10px] text-emerald-500 font-semibold">From DB Sessions</span>
                                        </div>
                                        <div className="p-3 bg-card border border-border rounded-2xl shadow-2xs">
                                            <span className="text-[10px] font-bold uppercase text-muted-foreground">Total Chats</span>
                                            <div className="text-lg font-black text-foreground mt-1">3</div>
                                            <span className="text-[10px] text-muted-foreground">MongoDB Sessions</span>
                                        </div>
                                    </div>

                                    <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs overflow-x-auto">
                                        <div className="text-xs font-extrabold text-foreground mb-3">Live Visitor Locations & Chat Durations</div>
                                        <table className="w-full text-left text-[11px]">
                                            <thead className="text-muted-foreground uppercase border-b border-border">
                                                <tr>
                                                    <th className="pb-2">Visitor Session ID</th>
                                                    <th className="pb-2">Location</th>
                                                    <th className="pb-2">Duration</th>
                                                    <th className="pb-2">Messages</th>
                                                    <th className="pb-2 text-right">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/60">
                                                <tr>
                                                    <td className="py-2.5 font-mono-code text-blue-600 dark:text-cyan-400">visitor_nxhpi598boo</td>
                                                    <td className="py-2.5 font-semibold">Karachi, Pakistan</td>
                                                    <td className="py-2.5 text-muted-foreground">5 seconds</td>
                                                    <td className="py-2.5 text-muted-foreground">1 msgs</td>
                                                    <td className="py-2.5 text-right"><span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 font-bold">View History</span></td>
                                                </tr>
                                                <tr>
                                                    <td className="py-2.5 font-mono-code text-blue-600 dark:text-cyan-400">visitor_pb816uw8gg</td>
                                                    <td className="py-2.5 font-semibold">Karachi, Pakistan</td>
                                                    <td className="py-2.5 text-muted-foreground">134 seconds</td>
                                                    <td className="py-2.5 text-muted-foreground">13 msgs</td>
                                                    <td className="py-2.5 text-right"><span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 font-bold">View History</span></td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-4 relative">
                                <div className="absolute -inset-3 bg-gradient-to-tr from-cyan-500/30 via-blue-600/20 to-indigo-600/30 rounded-[32px] blur-xl -z-10"></div>

                                <div className="card-3d-chatbot bg-[#0B1120] text-slate-100 border border-cyan-500/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[460px]">
                                    <div className="px-5 py-4 bg-[#070B14] border-b border-slate-800/90 flex items-center justify-between">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                                                <Bot className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <h4 className="font-extrabold text-sm text-cyan-400 leading-none">IT Experts</h4>
                                                <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-1">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Online • AI Agent
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-slate-800 text-slate-400">3D LIVE</span>
                                    </div>

                                    <div className="grid grid-cols-3 bg-[#0E1628] border-b border-slate-800 text-xs font-bold">
                                        <button
                                            onClick={() => setActiveWidgetTab('chat')}
                                            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${activeWidgetTab === 'chat' ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                                        >
                                            <MessageSquare className="w-3.5 h-3.5" /> Chat
                                        </button>
                                        <button
                                            onClick={() => setActiveWidgetTab('voice')}
                                            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${activeWidgetTab === 'voice' ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                                        >
                                            <PhoneCall className="w-3.5 h-3.5" /> Voice Call
                                        </button>
                                        <button
                                            onClick={() => setActiveWidgetTab('form')}
                                            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${activeWidgetTab === 'form' ? 'border-cyan-400 text-cyan-400 bg-cyan-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                                        >
                                            <FileText className="w-3.5 h-3.5" /> Form
                                        </button>
                                    </div>

                                    <div className="flex-1 p-4 overflow-y-auto flex flex-col justify-between">
                                        {activeWidgetTab === 'chat' && (
                                            <div className="space-y-3">
                                                {demoMessages.map((m, i) => (
                                                    <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                        <div className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed max-w-[85%] ${m.sender === 'user' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-[#182235] text-slate-200 border border-slate-800'}`}>
                                                            {m.text}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {activeWidgetTab === 'voice' && (
                                            <div className="my-auto text-center space-y-4 py-4">
                                                <div className={`w-20 h-20 mx-auto rounded-full bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center ${isCallActive ? 'animate-pulse ring-4 ring-cyan-500/20' : ''}`}>
                                                    <Volume2 className="w-9 h-9 text-cyan-400" />
                                                </div>
                                                <div>
                                                    <div className="text-sm font-bold text-white">{isCallActive ? 'AI Voice Agent Listening...' : 'Instant Robo Voice Call'}</div>
                                                    <p className="text-[11px] text-slate-400 mt-1">Speak naturally to query your SQL & Sheets data</p>
                                                </div>
                                                <button
                                                    onClick={() => setIsCallActive(!isCallActive)}
                                                    className={`px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${isCallActive ? 'bg-rose-500 text-white' : 'bg-cyan-500 text-slate-950'}`}
                                                >
                                                    {isCallActive ? 'End Voice Session' : 'Start Test Call'}
                                                </button>
                                            </div>
                                        )}

                                        {activeWidgetTab === 'form' && (
                                            <div className="space-y-2.5 my-auto">
                                                <div className="text-xs font-bold text-cyan-400">Quick Lead & Callback Form</div>
                                                <input type="text" placeholder="Full Name" className="w-full bg-[#131C31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none" />
                                                <input type="email" placeholder="Work Email" className="w-full bg-[#131C31] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none" />
                                                <button onClick={() => setActiveWidgetTab('chat')} className="w-full py-2.5 bg-cyan-500 text-slate-950 font-extrabold rounded-xl text-xs cursor-pointer">
                                                    Submit to CRM
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <form onSubmit={handleDemoSend} className="p-3 bg-[#070B14] border-t border-slate-800 flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={demoInput}
                                            onChange={(e) => setDemoInput(e.target.value)}
                                            placeholder="Type message..."
                                            className="flex-1 bg-[#131C31] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-500"
                                        />
                                        <button type="submit" className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold rounded-xl text-xs transition cursor-pointer">
                                            Send
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* =====================================================================
                CUSTOM 3D MODEL 01: VIEW RECENT DATABASE SETUPS (Separate Section)
               ===================================================================== */}
            <section id="module-recent-setups" className="py-24 px-6 max-w-7xl mx-auto w-full border-t border-border relative">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Side: Custom Built 3D Database Setups UI Model */}
                    <div className="lg:col-span-6 perspective-container">
                        <div className="model-3d-left bg-card border border-border rounded-3xl shadow-2xl overflow-hidden">
                            {/* Top Console Status Pill */}
                            <div className="px-4 py-3 bg-muted/60 border-b border-border flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center">
                                        H
                                    </span>
                                    <div>
                                        <div className="text-xs font-extrabold text-foreground leading-none">Hasnain Ai</div>
                                        <span className="text-[10px] text-muted-foreground">BASIC Plan</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] font-bold">
                                    <span className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        Quota: 943 / 1,000
                                    </span>
                                    <span className="px-2 py-1 rounded-lg bg-muted text-muted-foreground border border-border">
                                        18 days left
                                    </span>
                                </div>
                            </div>

                            {/* Inner Setups Table Model */}
                            <div className="p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-sm font-extrabold text-foreground">View Recent Database Setups</h4>
                                        <p className="text-[11px] text-muted-foreground">Click a source to inspect tables & column checkboxes</p>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg border border-border bg-background text-[10px] font-bold text-foreground inline-flex items-center gap-1">
                                        <RefreshCw className="w-3 h-3 text-blue-500" /> Refresh List
                                    </span>
                                </div>

                                <div className="space-y-2.5">
                                    {DB_SETUP_NODES.map((node, idx) => {
                                        const isSelected = activeDbIdx === idx;
                                        return (
                                            <div
                                                key={node.id}
                                                onClick={() => setActiveDbIdx(idx)}
                                                className={`p-3.5 rounded-2xl border transition cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-blue-500/5 border-blue-500/50 shadow-sm'
                                                        : 'bg-background/70 border-border hover:border-blue-500/30'
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <Database className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
                                                        <div>
                                                            <div className="text-xs font-extrabold text-foreground">{node.name}</div>
                                                            <div className="font-mono-code text-[10px] text-muted-foreground">{node.hash}</div>
                                                        </div>
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground font-semibold">
                                                        <strong className="text-foreground">{node.tables}</strong> • {node.cols}
                                                    </div>
                                                    <span className="text-[10px] font-extrabold text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-2.5 py-1 rounded-lg">
                                                        {node.status}
                                                    </span>
                                                </div>

                                                {isSelected && (
                                                    <div className="mt-3 pt-2.5 border-t border-border/70 flex flex-wrap items-center gap-1.5">
                                                        {node.columnsPreview.map((col) => (
                                                            <span
                                                                key={col}
                                                                className="font-mono-code text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1"
                                                            >
                                                                <Check className="w-2.5 h-2.5" /> {col}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Center: Orbit Around Point + Arrow Keys */}
                    <div className="lg:col-span-2 flex flex-col items-center justify-center py-2">
                        <div className="relative w-32 h-32 flex items-center justify-center">
                            <div className="orbit-ring absolute inset-0 rounded-full border border-dashed border-blue-500/40"></div>
                            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-mono-code text-xs font-extrabold flex items-center justify-center shadow-lg">
                                DB{activeDbIdx + 1}
                            </div>
                            {DB_SETUP_NODES.map((node, idx) => {
                                const pos = ['-top-2 left-1/2 -translate-x-1/2', 'bottom-1.5 left-1', 'bottom-1.5 right-1'];
                                return (
                                    <button
                                        key={node.id}
                                        type="button"
                                        onClick={() => setActiveDbIdx(idx)}
                                        aria-label={`Select ${node.name}`}
                                        className={`absolute ${pos[idx]} w-6 h-6 rounded-full text-[10px] font-extrabold border-2 transition cursor-pointer ${
                                            activeDbIdx === idx
                                                ? 'bg-cyan-500 text-slate-950 border-white scale-115 shadow-md'
                                                : 'bg-card text-muted-foreground border-border'
                                        }`}
                                    >
                                        {idx + 1}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveDbIdx((p) => (p - 1 + DB_SETUP_NODES.length) % DB_SETUP_NODES.length)}
                                aria-label="Previous data source"
                                className="w-9 h-9 rounded-xl bg-card hover:bg-muted border border-border flex items-center justify-center cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveDbIdx((p) => (p + 1) % DB_SETUP_NODES.length)}
                                aria-label="Next data source"
                                className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center cursor-pointer shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Right Side: Feature Description */}
                    <div className="lg:col-span-4 space-y-4">
                        <span className="font-mono-code text-[11px] font-extrabold text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-3 py-1 rounded-lg inline-block">
                            MODULE 01 • SCHEMA GOVERNANCE
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                            View Recent Database Setups
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Inspect connected SQL databases and Google Sheets in real time. Select exact tables and column checkboxes so your AI agent only reads approved business fields—currently inspecting{' '}
                            <span className="font-mono-code font-bold text-foreground">{currentDbNode.name}</span> ({currentDbNode.cols}).
                        </p>
                        <ul className="space-y-2.5 text-xs text-foreground pt-2">
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Live row & column checkbox filtering per data source</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>One-click Active User Profile sync & snippet export</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Supports MySQL, PostgreSQL, Supabase & Google Sheets</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* =====================================================================
                CUSTOM 3D MODEL 02: AI AGENT GENERATOR & CDN DEPLOY (Separate Section)
               ===================================================================== */}
            <section id="module-agent-generator" className="py-24 px-6 max-w-7xl mx-auto w-full border-t border-border bg-muted/20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Side: Feature Description */}
                    <div className="lg:col-span-4 space-y-4 order-2 lg:order-1">
                        <span className="font-mono-code text-[11px] font-extrabold text-indigo-600 dark:text-cyan-400 bg-indigo-500/10 px-3 py-1 rounded-lg inline-block">
                            MODULE 02 • CDN DEPLOYMENT
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                            AI Agent Generator & One-Line CDN Embed
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Track security posture, active plan tier, and message quota consumption (including carry-over credits) before embedding your widget anywhere with a single script tag.
                        </p>
                        <div className="p-4 rounded-2xl bg-card border border-border space-y-1">
                            <div className="text-[11px] font-extrabold text-blue-600 dark:text-cyan-400">
                                {currentAgentPoint.label} — {currentAgentPoint.value}
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">{currentAgentPoint.detail}</p>
                        </div>
                    </div>

                    {/* Center: Orbit Around Point + Arrow Keys */}
                    <div className="lg:col-span-2 flex flex-col items-center justify-center py-2 order-3 lg:order-2">
                        <div className="relative w-32 h-32 flex items-center justify-center">
                            <div className="orbit-ring absolute inset-0 rounded-full border border-dashed border-indigo-500/40"></div>
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-mono-code text-xs font-extrabold flex items-center justify-center shadow-lg">
                                CDN
                            </div>
                            {AGENT_METRICS_POINTS.map((pt, idx) => {
                                const pos = ['-top-2 left-1/2 -translate-x-1/2', 'bottom-1.5 left-1', 'bottom-1.5 right-1'];
                                return (
                                    <button
                                        key={pt.label}
                                        type="button"
                                        onClick={() => setActiveAgentPointIdx(idx)}
                                        aria-label={pt.label}
                                        className={`absolute ${pos[idx]} w-6 h-6 rounded-full text-[10px] font-extrabold border-2 transition cursor-pointer ${
                                            activeAgentPointIdx === idx
                                                ? 'bg-indigo-600 text-white border-white scale-115 shadow-md'
                                                : 'bg-card text-muted-foreground border-border'
                                        }`}
                                    >
                                        {idx + 1}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveAgentPointIdx((p) => (p - 1 + AGENT_METRICS_POINTS.length) % AGENT_METRICS_POINTS.length)}
                                aria-label="Previous agent highlight"
                                className="w-9 h-9 rounded-xl bg-card hover:bg-muted border border-border flex items-center justify-center cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveAgentPointIdx((p) => (p + 1) % AGENT_METRICS_POINTS.length)}
                                aria-label="Next agent highlight"
                                className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center cursor-pointer shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Right Side: Custom Built 3D AI Agent Generator UI Model */}
                    <div className="lg:col-span-6 perspective-container order-1 lg:order-3">
                        <div className="model-3d-right bg-card border border-border rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5">
                            {/* Top 3 KPI Mini-Cards */}
                            <div className="grid grid-cols-3 gap-2.5">
                                <div
                                    onClick={() => setActiveAgentPointIdx(0)}
                                    className={`p-3 rounded-2xl border cursor-pointer transition ${
                                        activeAgentPointIdx === 0 ? 'border-emerald-500 bg-emerald-500/5' : 'border-border bg-background/70'
                                    }`}
                                >
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Security Status</span>
                                    <span className="text-xs font-extrabold text-emerald-500 mt-1 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active & Secure
                                    </span>
                                </div>
                                <div
                                    onClick={() => setActiveAgentPointIdx(1)}
                                    className={`p-3 rounded-2xl border cursor-pointer transition ${
                                        activeAgentPointIdx === 1 ? 'border-blue-500 bg-blue-500/5' : 'border-border bg-background/70'
                                    }`}
                                >
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Active Plan Tier</span>
                                    <span className="text-xs font-black text-blue-600 dark:text-cyan-400 mt-1 block">BASIC PLAN</span>
                                </div>
                                <div
                                    onClick={() => setActiveAgentPointIdx(1)}
                                    className={`p-3 rounded-2xl border cursor-pointer transition ${
                                        activeAgentPointIdx === 1 ? 'border-amber-500 bg-amber-500/5' : 'border-border bg-background/70'
                                    }`}
                                >
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Message Quota</span>
                                    <span className="text-xs font-black text-foreground mt-1 block">57 / 1000</span>
                                    <span className="text-[9px] text-emerald-500 font-semibold">+500 carry-over</span>
                                </div>
                            </div>

                            {/* Deployed Agent Card + Progress Bar + CDN Code */}
                            <div className="p-4 rounded-2xl border border-border bg-background/60 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                                            <Bot className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-extrabold text-foreground">AI Agent Active & Deployed</div>
                                            <div className="text-[10px] text-muted-foreground">Embed widget script on your web application</div>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        BASIC TIER
                                    </span>
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] font-bold">
                                        <span className="text-foreground">Quota Consumption</span>
                                        <span className="text-muted-foreground">57 / 1000 Messages</span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                                        <div className="h-full w-[12%] rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"></div>
                                    </div>
                                    <div className="flex justify-between text-[10px] text-muted-foreground">
                                        <span>Base: 500 + Carry-Over: +500</span>
                                        <span className="font-bold text-foreground">943 remaining</span>
                                    </div>
                                </div>

                                {/* Dark CDN Script Box */}
                                <div className="rounded-xl bg-[#070B14] border border-slate-800 p-3 flex items-center justify-between gap-2">
                                    <code className="font-mono-code text-[10px] text-emerald-400 truncate">
                                        {`<script src="https://agentic-ai-website-driver.vercel.app/widget.js" data-agent-id="6ae5dda..."></script>`}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyCdn}
                                        className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                    >
                                        <Copy className="w-3 h-3" />
                                        <span>{copiedCdn ? 'Copied!' : 'Copy CDN'}</span>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => navigate('/authentication')}
                                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/20"
                                >
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>Edit Agent Configuration & Prompt</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* =====================================================================
                CUSTOM 3D MODEL 03: PLANS, ROLLOVER & BILLING ENGINE (Separate Section)
               ===================================================================== */}
            <section id="module-plans-billing" className="py-24 px-6 max-w-7xl mx-auto w-full border-t border-border">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Side: Custom Built 3D Plans & Billing UI Model */}
                    <div className="lg:col-span-6 perspective-container">
                        <div className="model-3d-left bg-card border border-border rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4">
                            {/* Rollover Active Banner */}
                            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Rollover Active: +500 carry-over chats added to your current cycle (18 days left).</span>
                            </div>

                            {/* 4 Billing Summary Stats */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                <div className="p-2.5 rounded-xl border border-border bg-background/70">
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Current Plan</span>
                                    <span className="text-xs font-black text-amber-500 mt-0.5 block">BASIC PLAN</span>
                                </div>
                                <div className="p-2.5 rounded-xl border border-border bg-background/70">
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Remaining Chats</span>
                                    <span className="text-xs font-black text-foreground mt-0.5 block">1000 / 1000</span>
                                </div>
                                <div className="p-2.5 rounded-xl border border-border bg-background/70">
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Validity Left</span>
                                    <span className="text-xs font-black text-foreground mt-0.5 flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-emerald-500" /> 18 Days
                                    </span>
                                </div>
                                <div className="p-2.5 rounded-xl border border-border bg-background/70">
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Customer Chat</span>
                                    <span className="text-xs font-black text-emerald-500 mt-0.5 block">Active</span>
                                </div>
                            </div>

                            {/* 4 Interactive Plan Cards Preview */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {BILLING_TIERS_SHOWCASE.map((tier, idx) => {
                                    const isFocused = activeBillingTierIdx === idx;
                                    return (
                                        <div
                                            key={tier.id}
                                            onClick={() => setActiveBillingTierIdx(idx)}
                                            className={`p-3 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-2.5 ${
                                                tier.current
                                                    ? 'border-amber-500 bg-amber-500/5 ring-2 ring-amber-500/20'
                                                    : isFocused
                                                    ? 'border-blue-500 bg-blue-500/5'
                                                    : 'border-border bg-background/60'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-1">
                                                    <span className="text-[11px] font-extrabold text-foreground">{tier.name}</span>
                                                    {tier.current && (
                                                        <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                                            CURRENT
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-base font-black text-foreground mt-1">
                                                    {tier.price} <span className="text-[9px] font-normal text-muted-foreground">{tier.cycle}</span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground mt-1">Quota: {tier.quota}</div>
                                                {tier.rollover && (
                                                    <div className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 leading-tight">
                                                        {tier.rollover}
                                                    </div>
                                                )}
                                            </div>

                                            <span
                                                className={`w-full py-1.5 rounded-lg text-[10px] font-extrabold text-center block ${
                                                    tier.disabled
                                                        ? 'bg-muted text-muted-foreground'
                                                        : tier.current
                                                        ? 'bg-amber-600 text-white'
                                                        : 'bg-emerald-600 text-white'
                                                }`}
                                            >
                                                {tier.cta}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Center: Orbit Around Point + Arrow Keys */}
                    <div className="lg:col-span-2 flex flex-col items-center justify-center py-2">
                        <div className="relative w-32 h-32 flex items-center justify-center">
                            <div className="orbit-ring absolute inset-0 rounded-full border border-dashed border-amber-500/40"></div>
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg">
                                <Crown className="w-5 h-5" />
                            </div>
                            {BILLING_TIERS_SHOWCASE.map((tier, idx) => {
                                const pos = [
                                    '-top-2 left-1/2 -translate-x-1/2',
                                    'top-1/2 -right-2 -translate-y-1/2',
                                    '-bottom-2 left-1/2 -translate-x-1/2',
                                    'top-1/2 -left-2 -translate-y-1/2'
                                ];
                                return (
                                    <button
                                        key={tier.id}
                                        type="button"
                                        onClick={() => setActiveBillingTierIdx(idx)}
                                        aria-label={tier.name}
                                        className={`absolute ${pos[idx]} w-6 h-6 rounded-full text-[10px] font-extrabold border-2 transition cursor-pointer ${
                                            activeBillingTierIdx === idx
                                                ? 'bg-amber-500 text-slate-950 border-white scale-115 shadow-md'
                                                : 'bg-card text-muted-foreground border-border'
                                        }`}
                                    >
                                        {idx + 1}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveBillingTierIdx((p) => (p - 1 + BILLING_TIERS_SHOWCASE.length) % BILLING_TIERS_SHOWCASE.length)}
                                aria-label="Previous plan tier"
                                className="w-9 h-9 rounded-xl bg-card hover:bg-muted border border-border flex items-center justify-center cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveBillingTierIdx((p) => (p + 1) % BILLING_TIERS_SHOWCASE.length)}
                                aria-label="Next plan tier"
                                className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center cursor-pointer shadow-sm"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Right Side: Feature Description */}
                    <div className="lg:col-span-4 space-y-4">
                        <span className="font-mono-code text-[11px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg inline-block">
                            MODULE 03 • QUOTA & ROLLOVER ENGINE
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                            Smart Resubscribe & Quota Rollover
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Never lose unused messages when renewing early. Inspecting{' '}
                            <span className="font-bold text-foreground">{currentBillingTier.name}</span> ({currentBillingTier.quota} —{' '}
                            {currentBillingTier.price} {currentBillingTier.cycle}). If a tenant exhausts quota mid-cycle or renews before expiry, unused chats roll over seamlessly.
                        </p>
                        <ul className="space-y-2.5 text-xs text-foreground pt-2">
                            <li className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                                <span>Automated 5-day expiry alerts & 30-day cycle enforcement</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Instant Resubscribe button when quota runs out early</span>
                            </li>
                            <li className="flex items-center gap-2">
                                <Lock className="w-4 h-4 text-blue-500 shrink-0" />
                                <span>Dashboard stays accessible while public widget locks on expiry</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Supported Integrations Bar */}
            <section className="py-10 px-6 border-y border-border bg-muted/30">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                        Native Data & AI Connectors
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-extrabold text-foreground/80">
                        <span className="flex items-center gap-2"><Database className="w-4 h-4 text-emerald-500" /> Supabase</span>
                        <span className="flex items-center gap-2"><Server className="w-4 h-4 text-blue-500" /> PostgreSQL & MySQL</span>
                        <span className="flex items-center gap-2"><Layers className="w-4 h-4 text-green-600" /> Google Sheets & Excel</span>
                        <span className="flex items-center gap-2"><Cpu className="w-4 h-4 text-amber-500" /> Groq & OpenAI LLMs</span>
                        <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-indigo-500" /> MongoDB Telemetry</span>
                    </div>
                </div>
            </section>

            {/* How It Works */}
            <section id="workflow" className="py-24 px-6 max-w-7xl mx-auto w-full">
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-3.5 py-1 rounded-full">
                        3-Step Deployment Flow
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                        From Raw Database to Live AI Agent in 3 Minutes
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Zero complex coding required. Connect your data source, customize your agent rules, and embed anywhere.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="p-8 bg-card border border-border rounded-3xl shadow-xs relative space-y-4">
                        <span className="font-mono-code text-xs font-extrabold text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-3 py-1 rounded-lg">
                            STEP 01
                        </span>
                        <h3 className="text-lg font-extrabold text-foreground">Connect Live Data Source</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Link your Supabase tables, SQL database, or upload Excel/Google Sheets. Our engine parses schemas and rows automatically.
                        </p>
                    </div>

                    <div className="p-8 bg-card border border-border rounded-3xl shadow-xs relative space-y-4">
                        <span className="font-mono-code text-xs font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-lg">
                            STEP 02
                        </span>
                        <h3 className="text-lg font-extrabold text-foreground">Configure AI Prompt & Voice</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Set custom system instructions, enable Chat, Voice Call, and Form modes, and supply your preferred LLM API keys.
                        </p>
                    </div>

                    <div className="p-8 bg-card border border-border rounded-3xl shadow-xs relative space-y-4">
                        <span className="font-mono-code text-xs font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-lg">
                            STEP 03
                        </span>
                        <h3 className="text-lg font-extrabold text-foreground">Embed & Monitor Telemetry</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Paste one script tag onto your website and monitor live visitor locations, chat durations, and quota usage in real time.
                        </p>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section id="features" className="py-24 px-6 max-w-7xl mx-auto w-full border-t border-border">
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-3.5 py-1 rounded-full">
                        Enterprise Architecture
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                        Built for Scale, Isolation & Control
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Every component is engineered for multi-tenant reliability and real-time operational context.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-blue-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-cyan-400 flex items-center justify-center">
                            <Database className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Multi-Source Live Sync</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Sync table schemas and rows dynamically from Supabase, MySQL, PostgreSQL, and Google Sheets without manual re-training.
                        </p>
                    </div>

                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-indigo-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Dynamic Plan Lockdown</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Integrated subscription control engine enforcing trial limits, expiration rules, account suspension, and manual payment slip verification.
                        </p>
                    </div>

                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-emerald-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <MessageSquare className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Visitor Session Analytics</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Track visitor city/country routing, average chat durations, and message volume per isolated session ID in MongoDB.
                        </p>
                    </div>

                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-cyan-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                            <PhoneCall className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Omni-Channel Voice & Chat</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Give customers the choice of instant AI text chat, interactive voice calls, or structured lead forms inside one unified widget.
                        </p>
                    </div>

                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-amber-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                            <Lock className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Bring-Your-Own API Key</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Tenants maintain complete control over their LLM provider keys and token usage with zero middleman markups.
                        </p>
                    </div>

                    <div className="p-7 bg-card rounded-3xl border border-border shadow-xs hover:border-purple-500/40 transition space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                            <Activity className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">Superadmin 360° Governance</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Monitor daily, monthly, and yearly revenue charts, broadcast global announcements, and audit tenant payment ledgers.
                        </p>
                    </div>
                </div>
            </section>

            {/* Dynamic Geo-IP Multi-Currency Pricing Section */}
            <section id="pricing" className="py-24 px-6 max-w-7xl mx-auto w-full border-t border-border">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-16">
                    <div className="space-y-3 max-w-2xl">
                        <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-3.5 py-1 rounded-full">
                            Transparent Enterprise Tiers
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                            Flexible Pricing Plans
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Showing prices in <span className="font-bold text-foreground">{activeCurrencyCode}</span>
                            {detectedCountry ? ` • Detected Region: ${detectedCountry}` : ''}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start md:self-auto">
                        <label htmlFor="currency-switcher" className="text-xs font-bold text-muted-foreground">
                            Currency:
                        </label>
                        <select
                            id="currency-switcher"
                            value={activeCurrencyCode}
                            onChange={handleCurrencySelect}
                            className="bg-card border border-border rounded-xl px-3.5 py-2.5 text-xs font-bold text-foreground outline-none focus:border-blue-500 cursor-pointer"
                        >
                            {CURRENCY_OPTIONS.map((opt) => (
                                <option key={opt.code} value={opt.code}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                    {landingPlans.map((plan) => (
                        <div
                            key={plan._id}
                            className={`bg-card p-7 rounded-3xl flex flex-col justify-between transition relative ${
                                plan.isPopular
                                    ? 'border-2 border-blue-600 dark:border-cyan-500 shadow-xl'
                                    : 'border border-border shadow-xs hover:shadow-md'
                            }`}
                        >
                            {plan.isPopular && (
                                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-[10px] font-extrabold px-4 py-1 rounded-full uppercase tracking-wider shadow-md">
                                    Most Popular
                                </span>
                            )}

                            <div>
                                <span className="text-[11px] font-extrabold uppercase text-blue-600 dark:text-cyan-400 tracking-wider">
                                    {plan.tag}
                                </span>
                                <h3 className="text-xl font-extrabold text-foreground mt-1">{plan.name}</h3>
                                <p className="text-xs text-muted-foreground mt-1">{plan.description}</p>
                                <div className="text-4xl font-extrabold text-foreground my-5">
                                    {formatMoney(plan)}{' '}
                                    <span className="text-xs font-semibold text-muted-foreground">{plan.billingLabel}</span>
                                </div>
                                {activeCurrencyCode !== (plan.currency || 'USD') && plan.priceMonthly > 0 && (
                                    <p className="text-[11px] text-muted-foreground -mt-3 mb-4">
                                        Base rate: ${plan.priceMonthly} {plan.currency || 'USD'}
                                    </p>
                                )}
                                <ul className="space-y-3 text-xs text-muted-foreground mb-8 border-t border-border pt-5">
                                    {plan.features.map((feat, idx) => (
                                        <li key={idx} className="flex items-center gap-2.5">
                                            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <button
                                onClick={() => navigate('/authentication')}
                                className={`w-full py-3 font-bold rounded-xl text-xs transition cursor-pointer ${
                                    plan.isPopular
                                        ? 'bg-gradient-to-r from-blue-600 to-cyan-500 hover:opacity-95 text-white shadow-lg shadow-blue-600/25'
                                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                                }`}
                            >
                                {plan.priceMonthly === 0 ? 'Get Started Free' : `Select ${plan.name.replace(/\s+Plan$/i, '')}`}
                            </button>
                        </div>
                    ))}
                </div>
            </section>

            {/* FAQs */}
            <section id="faqs" className="py-24 px-6 max-w-4xl mx-auto w-full border-t border-border">
                <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
                    <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-cyan-400 bg-blue-500/10 px-3.5 py-1 rounded-full">
                        Knowledge Base
                    </span>
                    <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Frequently Asked Questions</h2>
                    <p className="text-sm text-muted-foreground">
                        Technical and billing details about the NWeb Console AI platform
                    </p>
                </div>

                <div className="space-y-3.5">
                    {faqs.map((faq, idx) => (
                        <div key={idx} className="bg-card border border-border rounded-2xl overflow-hidden shadow-2xs">
                            <button
                                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                                className="w-full p-5 text-left flex justify-between items-center font-bold text-sm text-foreground hover:bg-muted/40 cursor-pointer transition"
                            >
                                <span>{faq.q}</span>
                                <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-300 ${openFaq === idx ? 'rotate-180 text-blue-600 dark:text-cyan-400' : ''}`} />
                            </button>
                            {openFaq === idx && (
                                <div className="px-5 pb-5 text-xs text-muted-foreground leading-relaxed border-t border-border/60 pt-3.5">
                                    {faq.a}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Pre-Footer CTA */}
            <section className="px-6 pb-20 max-w-7xl mx-auto w-full">
                <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-8 sm:p-12 border border-blue-500/20 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8">
                    <div className="space-y-3 max-w-xl text-center lg:text-left">
                        <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                            Ready to Automate Customer Support & Sales?
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                            Deploy Your First Database-Connected AI Agent Today
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            Start with 15 free messages—no credit card required. Connect your SQL database or Google Sheet in under 3 minutes.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                        <button
                            onClick={() => navigate('/authentication')}
                            className="px-7 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold rounded-2xl text-xs transition cursor-pointer shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
                        >
                            <span>Create Free Workspace</span>
                            <ArrowUpRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="mt-auto border-t border-border pt-16 pb-10 px-6 bg-card">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12 text-xs">
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center font-black">
                                <Cpu className="w-5 h-5" />
                            </div>
                            <span className="font-extrabold text-base text-foreground">NWeb Console</span>
                        </div>
                        <p className="text-muted-foreground leading-relaxed max-w-sm">
                            Enterprise multi-tier AI agent infrastructure connecting live SQL, Supabase, and Google Sheets to autonomous voice and chat assistants.
                        </p>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            All API & Telemetry Nodes Operational
                        </div>
                    </div>

                    <div>
                        <h4 className="font-extrabold text-foreground mb-4 uppercase tracking-wider text-[11px]">Product</h4>
                        <ul className="space-y-2.5 text-muted-foreground font-medium">
                            <li><a href="#showcase" className="hover:text-foreground transition">3D AI Agent Widget</a></li>
                            <li><a href="#module-recent-setups" className="hover:text-foreground transition">Database Setups</a></li>
                            <li><a href="#module-agent-generator" className="hover:text-foreground transition">CDN Agent Generator</a></li>
                            <li><a href="#module-plans-billing" className="hover:text-foreground transition">Rollover & Billing</a></li>
                            <li><a href="#pricing" className="hover:text-foreground transition">Enterprise Plans</a></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-extrabold text-foreground mb-4 uppercase tracking-wider text-[11px]">Developers</h4>
                        <ul className="space-y-2.5 text-muted-foreground font-medium">
                            <li><a href="#faqs" className="hover:text-foreground transition">API Documentation</a></li>
                            <li><a href="#faqs" className="hover:text-foreground transition">Webhook Integration</a></li>
                            <li><a href="#faqs" className="hover:text-foreground transition">Multi-Tenant Security</a></li>
                            <li><a href="#faqs" className="hover:text-foreground transition">System FAQs</a></li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-extrabold text-foreground mb-4 uppercase tracking-wider text-[11px]">Legal & Compliance</h4>
                        <ul className="space-y-2.5 text-muted-foreground font-medium">
                            <li><a href="#" className="hover:text-foreground transition">Privacy Policy</a></li>
                            <li><a href="#" className="hover:text-foreground transition">Terms of Service</a></li>
                            <li><a href="#" className="hover:text-foreground transition">Data Isolation SLA</a></li>
                        </ul>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground font-medium">
                    <div>© 2026 NWeb Console. All rights reserved.</div>
                    <div className="font-mono-code text-[11px]">v2.6.0 • Enterprise AI Core</div>
                </div>
            </footer>
        </div>
    );
}