import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Bot,
    Mail,
    Lock,
    User,
    Building,
    Phone,
    MapPin,
    Globe,
    Eye,
    EyeOff,
    Sun,
    Moon,
    ShieldCheck,
    CreditCard,
    Upload,
    ArrowRight,
    Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';
import '../App.css';

const FALLBACK_PLANS = [
    { slug: 'free', name: 'Free Trial', price: 0, currency: 'USD', messageQuota: 15, isUnlimited: false, validityDays: 30 },
    { slug: 'basic', name: 'Basic Plan', price: 29, currency: 'USD', messageQuota: 500, isUnlimited: false, validityDays: 30 },
    { slug: 'silver', name: 'Silver Plan', price: 79, currency: 'USD', messageQuota: 3000, isUnlimited: false, validityDays: 30 },
    { slug: 'golden', name: 'Golden Plan', price: 149, currency: 'USD', messageQuota: null, isUnlimited: true, validityDays: 30 }
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,24}$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const MAX_SLIP_SIZE_BYTES = 5 * 1024 * 1024;

function validateField(fieldName, values, { isLogin, isFreePlan, paymentSlip }) {
    switch (fieldName) {
        case 'email': {
            const email = String(values.email || '').trim();
            if (!email) return 'Email address is required.';
            if (!EMAIL_REGEX.test(email)) return 'Please enter a valid email address.';
            return '';
        }
        case 'password': {
            const password = String(values.password || '');
            if (!password) return 'Password is required.';
            if (!isLogin && !STRONG_PASSWORD_REGEX.test(password)) {
                return 'Password must be at least 8 chars with uppercase, lowercase, number, and special character.';
            }
            return '';
        }
        case 'name': {
            if (isLogin) return '';
            const name = String(values.name || '').trim();
            if (!name || name.length < 2) return 'Full name must be at least 2 characters.';
            return '';
        }
        case 'username': {
            if (isLogin) return '';
            const username = String(values.username || '').trim();
            if (!username) return 'User name is required.';
            if (!USERNAME_REGEX.test(username)) {
                return 'Username must be 3-24 chars (letters, numbers, _, - only).';
            }
            return '';
        }
        case 'businessName': {
            if (isLogin) return '';
            const businessName = String(values.businessName || '').trim();
            if (!businessName || businessName.length < 2) {
                return 'Business name must be at least 2 characters.';
            }
            return '';
        }
        case 'phone': {
            if (isLogin) return '';
            const phoneDigits = String(values.phone || '').replace(/\D/g, '');
            if (phoneDigits.length !== 11) return 'Phone number must be 11 digits.';
            return '';
        }
        case 'city': {
            if (isLogin) return '';
            const city = String(values.city || '').trim();
            if (!city || city.length < 2) return 'City is required.';
            return '';
        }
        case 'country': {
            if (isLogin) return '';
            const country = String(values.country || '').trim();
            if (!country || country.length < 2) return 'Country is required.';
            return '';
        }
        case 'paymentSlip': {
            if (isLogin || isFreePlan) return '';
            if (!paymentSlip) return 'Payment receipt is required for paid plans.';
            if (paymentSlip.size > MAX_SLIP_SIZE_BYTES) {
                return 'Payment receipt must be 5 MB or smaller.';
            }
            return '';
        }
        default:
            return '';
    }
}

function validateAllFields(values, ctx) {
    const fieldsToCheck = ctx.isLogin
        ? ['email', 'password']
        : ['name', 'username', 'businessName', 'phone', 'city', 'country', 'email', 'password', 'paymentSlip'];

    const errors = {};
    for (const field of fieldsToCheck) {
        const msg = validateField(field, values, ctx);
        if (msg) errors[field] = msg;
    }
    return errors;
}

export default function AuthPage() {
    const navigate = useNavigate();
    const [isDark, setIsDark] = useState(false);
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [plans, setPlans] = useState(FALLBACK_PLANS);
    const [paymentSlip, setPaymentSlip] = useState(null);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        username: '',
        businessName: '',
        email: '',
        phone: '',
        city: '',
        country: '',
        planType: 'free',
        password: ''
    });

    useEffect(() => {
        let mounted = true;
        const loadPlans = async () => {
            const endpoints = ['/plans', '/subscription/plans', '/admin/plans/public'];
            for (const ep of endpoints) {
                try {
                    const res = await API.get(ep);
                    const list = res.data?.plans || res.data?.data || (Array.isArray(res.data) ? res.data : null);
                    if (Array.isArray(list) && list.length > 0 && mounted) {
                        const active = list.filter((p) => p.isActive !== false);
                        if (active.length > 0) {
                            setPlans(active);
                            if (!active.some((p) => p.slug === formData.planType)) {
                                setFormData((prev) => ({ ...prev, planType: active[0].slug }));
                            }
                        }
                        break;
                    }
                } catch (_) {
                    // Try next endpoint
                }
            }
        };
        loadPlans();
        return () => {
            mounted = false;
        };
    }, []);

    const selectedPlan = plans.find((p) => p.slug === formData.planType) || plans[0] || FALLBACK_PLANS[0];
    const isFreePlan = selectedPlan?.slug === 'free' || Number(selectedPlan?.price || 0) === 0;

    const handleChange = (e) => {
        const { name, value } = e.target;
        const nextValues = { ...formData, [name]: value };
        setFormData(nextValues);
        setTouched((prev) => ({ ...prev, [name]: true }));

        const errMsg = validateField(name, nextValues, {
            isLogin,
            isFreePlan,
            paymentSlip
        });
        setErrors((prev) => ({ ...prev, [name]: errMsg }));
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched((prev) => ({ ...prev, [name]: true }));
        const errMsg = validateField(name, formData, {
            isLogin,
            isFreePlan,
            paymentSlip
        });
        setErrors((prev) => ({ ...prev, [name]: errMsg }));
    };

    const handlePlanSelect = (slug) => {
        const nextValues = { ...formData, planType: slug };
        setFormData(nextValues);
        const nextPlan = plans.find((p) => p.slug === slug) || plans[0] || FALLBACK_PLANS[0];
        const nextIsFree = nextPlan?.slug === 'free' || Number(nextPlan?.price || 0) === 0;
        if (nextIsFree || touched.paymentSlip) {
            const slipErr = validateField('paymentSlip', nextValues, {
                isLogin,
                isFreePlan: nextIsFree,
                paymentSlip
            });
            setErrors((prev) => ({ ...prev, paymentSlip: slipErr }));
        }
    };

    const handleModeSwitch = (loginMode) => {
        setIsLogin(loginMode);
        setErrors({});
        setTouched({});
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const ctx = { isLogin, isFreePlan, paymentSlip };
        const validationErrors = validateAllFields(formData, ctx);
        setErrors(validationErrors);
        setTouched({
            name: true,
            username: true,
            businessName: true,
            phone: true,
            city: true,
            country: true,
            email: true,
            password: true,
            paymentSlip: true
        });

        const firstError = Object.values(validationErrors)[0];
        if (firstError) {
            toast.error(firstError);
            return;
        }

        setLoading(true);

        try {
            if (isLogin) {
                const res = await API.post('/auth/login', {
                    email: formData.email.trim(),
                    password: formData.password
                });

                if (res.data.token) {
                    toast.success('Signed in successfully.');
                    localStorage.setItem('token', res.data.token);
                    if (res.data.user) {
                        localStorage.setItem('user', JSON.stringify(res.data.user));
                    }
                    navigate('/dashboard');
                }
            } else {
                const payload = new FormData();
                Object.entries(formData).forEach(([key, val]) => {
                    payload.append(key, typeof val === 'string' ? val.trim() : val);
                });
                if (!isFreePlan && paymentSlip) {
                    payload.append('paymentSlip', paymentSlip);
                }

                const res = await API.post('/auth/registerUser', payload);

                if (isFreePlan && res.data.token) {
                    toast.success('Account created! Redirecting to dashboard...');
                    localStorage.setItem('token', res.data.token);
                    if (res.data.user) {
                        localStorage.setItem('user', JSON.stringify(res.data.user));
                    }
                    navigate('/dashboard');
                } else {
                    toast.info('Registration & payment slip submitted. Admin will verify within 24 hours.');
                    setIsLogin(true);
                }
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const showErr = (field) => Boolean(touched[field] && errors[field]);

    return (
        <div
            className={`min-h-screen flex flex-col justify-between p-4 sm:p-6 ${
                isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-100 text-gray-900'
            }`}
        >
            {/* Top Bar */}
            <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2">
                <div onClick={() => navigate('/')} className="flex items-center gap-2.5 cursor-pointer">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                        <Bot className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="text-base font-bold leading-tight">NWeb AI</div>
                        <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Enterprise Portal
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setIsDark(!isDark)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        isDark
                            ? 'bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700'
                            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                >
                    {isDark ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
                    <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
            </header>

            {/* Main Card */}
            <main className="w-full max-w-5xl mx-auto my-auto py-4">
                <div
                    className={`rounded-2xl border overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                        isDark ? 'bg-gray-900 border-gray-800 shadow-lg' : 'bg-white border-gray-200 shadow-md'
                    }`}
                >
                    {/* Left Column */}
                    <div className="hidden lg:flex lg:col-span-4 flex-col justify-between p-7 bg-slate-900 text-white">
                        <div className="space-y-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold">
                                <ShieldCheck className="w-4 h-4" />
                                <span>Enterprise Workspace</span>
                            </div>
                            <h2 className="text-xl font-bold leading-snug">
                                Manage your AI agents, leads, and data in one place.
                            </h2>
                            <p className="text-xs text-gray-300 leading-relaxed">
                                Sign in to access your workspace dashboard or register a new business account with your selected plan.
                            </p>
                        </div>

                        <div className="space-y-2 text-xs text-gray-300 border-t border-gray-800 pt-4">
                            <div>• Isolated business workspace & data</div>
                            <div>• Live chat, voice & lead tracking</div>
                            <div>• Flexible trial & paid subscription plans</div>
                        </div>
                    </div>

                    {/* Right Form Column */}
                    <div className="lg:col-span-8 p-6 sm:p-8">
                        <div
                            className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 mb-6 border-b ${
                                isDark ? 'border-gray-800' : 'border-gray-200'
                            }`}
                        >
                            <div>
                                <h1 className="text-xl font-bold">
                                    {isLogin ? 'Sign in to your account' : 'Create a business account'}
                                </h1>
                                <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    {isLogin ? 'Enter your email and password to continue.' : 'Fill in your business details to get started.'}
                                </p>
                            </div>

                            <div
                                className={`inline-flex p-1 rounded-lg border text-xs font-semibold ${
                                    isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => handleModeSwitch(true)}
                                    className={`px-4 py-1.5 rounded-md cursor-pointer ${
                                        isLogin
                                            ? 'bg-blue-600 text-white'
                                            : isDark
                                            ? 'text-gray-300 hover:text-white'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    Login
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleModeSwitch(false)}
                                    className={`px-4 py-1.5 rounded-md cursor-pointer ${
                                        !isLogin
                                            ? 'bg-blue-600 text-white'
                                            : isDark
                                            ? 'text-gray-300 hover:text-white'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    Register
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} noValidate className="space-y-4">
                            {!isLogin && (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Full Name
                                            </label>
                                            <div className="relative">
                                                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="Your name"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('name')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('name') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('name') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('name') && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                                        </div>
                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                User Name
                                            </label>
                                            <div className="relative">
                                                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="username"
                                                    value={formData.username}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="Your Username"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('username')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('username') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('username') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('username') && <p className="text-xs text-red-500 mt-1">{errors.username}</p>}
                                        </div>

                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Business Name
                                            </label>
                                            <div className="relative">
                                                <Building className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="businessName"
                                                    value={formData.businessName}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="Company or store name"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('businessName')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('businessName') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('businessName') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('businessName') && <p className="text-xs text-red-500 mt-1">{errors.businessName}</p>}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Phone
                                            </label>
                                            <div className="relative">
                                                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="03001234567"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('phone')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('phone') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('phone') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('phone') && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                                        </div>

                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                City
                                            </label>
                                            <div className="relative">
                                                <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="city"
                                                    value={formData.city}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="Karachi"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('city')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('city') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('city') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('city') && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
                                        </div>

                                        <div>
                                            <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Country
                                            </label>
                                            <div className="relative">
                                                <Globe className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                                <input
                                                    type="text"
                                                    name="country"
                                                    value={formData.country}
                                                    onChange={handleChange}
                                                    onBlur={handleBlur}
                                                    placeholder="Pakistan"
                                                    required
                                                    className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                        showErr('country')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                            : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                                    } ${isDark && showErr('country') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('country') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                                />
                                            </div>
                                            {showErr('country') && <p className="text-xs text-red-500 mt-1">{errors.country}</p>}
                                        </div>
                                    </div>

                                    {/* Plan Selection */}
                                    <div>
                                        <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                            Select Plan
                                        </label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {plans.map((plan) => {
                                                const active = formData.planType === plan.slug;
                                                const price = Number(plan.price) || 0;
                                                return (
                                                    <button
                                                        key={plan._id || plan.slug}
                                                        type="button"
                                                        onClick={() => handlePlanSelect(plan.slug)}
                                                        className={`p-3 rounded-lg border text-left cursor-pointer ${
                                                            active
                                                                ? isDark
                                                                    ? 'border-blue-500 bg-blue-950/50'
                                                                    : 'border-blue-600 bg-blue-50'
                                                                : isDark
                                                                ? 'border-gray-800 bg-gray-800/60 hover:border-gray-700'
                                                                : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between text-xs font-bold">
                                                            <span>{plan.name}</span>
                                                            <span className={isDark ? 'text-blue-400' : 'text-blue-600'}>
                                                                {price === 0 ? 'Free' : `${plan.currency === 'PKR' ? 'Rs ' : '$'}${price}`}
                                                            </span>
                                                        </div>
                                                        <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                                            {plan.isUnlimited
                                                                ? 'Unlimited messages'
                                                                : `${Number(plan.messageQuota || 0).toLocaleString()} messages / ${plan.validityDays || 30} days`}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Payment Slip for Paid Plans */}
                                    {!isFreePlan && (
                                        <div
                                            className={`p-4 rounded-xl border space-y-3 ${
                                                isDark ? 'bg-gray-800/50 border-gray-800' : 'bg-gray-50 border-gray-200'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between text-xs font-bold">
                                                <span className={`flex items-center gap-1.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                                                    <CreditCard className="w-4 h-4" />
                                                    Payment Details ({selectedPlan?.name})
                                                </span>
                                                <span>
                                                    {selectedPlan?.currency === 'PKR' ? 'Rs ' : '$'}
                                                    {selectedPlan?.price}
                                                </span>
                                            </div>
                                            <div className={`text-xs space-y-0.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                <div>Account Title: NWeb Solutions</div>
                                                <div>JazzCash / Transfer: 0300-1234567</div>
                                            </div>
                                            <div>
                                                <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Upload className="w-3.5 h-3.5" /> Upload Payment Receipt
                                                    </span>
                                                </label>
                                                <input
                                                    type="file"
                                                    accept="image/*,.pdf"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0] || null;
                                                        setPaymentSlip(file);
                                                        setTouched((prev) => ({ ...prev, paymentSlip: true }));
                                                        const slipErr = validateField('paymentSlip', formData, {
                                                            isLogin,
                                                            isFreePlan,
                                                            paymentSlip: file
                                                        });
                                                        setErrors((prev) => ({ ...prev, paymentSlip: slipErr }));
                                                    }}
                                                    required={!isFreePlan}
                                                    className={`w-full text-xs border rounded-lg p-2 cursor-pointer ${
                                                        showErr('paymentSlip')
                                                            ? 'border-red-500'
                                                            : isDark
                                                            ? 'text-gray-300 bg-gray-900 border-gray-700'
                                                            : 'text-gray-700 bg-white border-gray-300'
                                                    } ${isDark && showErr('paymentSlip') ? 'text-gray-300 bg-gray-900' : ''} ${!isDark && showErr('paymentSlip') ? 'text-gray-700 bg-white' : ''}`}
                                                />
                                                {showErr('paymentSlip') && <p className="text-xs text-red-500 mt-1">{errors.paymentSlip}</p>}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            {/* Email & Password */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className={isLogin ? 'sm:col-span-2' : ''}>
                                    <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            placeholder="you@company.com"
                                            required
                                            className={`w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none ${
                                                showErr('email')
                                                    ? 'border-red-500'
                                                    : isDark
                                                    ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                    : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                            } ${isDark && showErr('email') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('email') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                        />
                                    </div>
                                    {showErr('email') && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                                </div>

                                <div className={isLogin ? 'sm:col-span-2' : ''}>
                                    <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            placeholder="Enter password"
                                            required
                                            className={`w-full rounded-lg border pl-9 pr-9 py-2.5 text-sm outline-none ${
                                                showErr('password')
                                                    ? 'border-red-500'
                                                    : isDark
                                                    ? 'bg-gray-800 border-gray-700 focus:border-blue-500 text-white placeholder-gray-400'
                                                    : 'bg-gray-50 border-gray-300 focus:bg-white focus:border-blue-600 text-gray-900 placeholder-gray-400'
                                            } ${isDark && showErr('password') ? 'bg-gray-800 text-white placeholder-gray-400' : ''} ${!isDark && showErr('password') ? 'bg-gray-50 text-gray-900 placeholder-gray-400' : ''}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="text-gray-400 hover:text-gray-600 absolute right-3 top-3 cursor-pointer"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    {showErr('password') && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <>
                                        <span>{isLogin ? 'Sign In' : isFreePlan ? 'Create Free Account' : 'Submit Registration'}</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="w-full max-w-5xl mx-auto text-center text-xs text-gray-500 py-2">
                © 2026 NWeb AI · Enterprise Portal
            </footer>
        </div>
    );
}