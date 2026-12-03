import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import DashboardHeader from '../components/DashboardHeader';
import API from '../services/api';
import { toast } from 'react-toastify';
import { Loader2 } from 'lucide-react';
import TopAlertBanner from '../components/TopAlertBanner';

export default function DashboardLayout() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({});
    const [recentSetups, setRecentSetups] = useState([]);
    const [agent, setAgent] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [analyticsSessions, setAnalyticsSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDarkMode, setIsDarkMode] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            return savedTheme === 'dark';
        }
        localStorage.setItem('theme', 'light');
        return false;
    });
    const [activeSystemBroadcast, setActiveSystemBroadcast] = useState(null);
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    const userName = userData.name || 'User';

    useEffect(() => {
        const fetchBroadcast = async () => {
            try {
                const res = await API.get('/admin/system-broadcast');
                if (res.data && res.data.success && res.data.broadcast) {
                    setActiveSystemBroadcast(res.data.broadcast);
                }
            } catch (err) {
                console.log('No active broadcast found:', err.message);
            }
        };
        fetchBroadcast();
    }, []);

    const toggleDarkMode = () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        localStorage.setItem('theme', newMode ? 'dark' : 'light');
        if (newMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const [statsRes, setupsRes, subRes] = await Promise.all([
                API.get('/dashboard/stats'),
                API.get('/dashboard/recent-setups'),
                API.get('/upgrade/status').catch(() => ({ data: null }))
            ]);
            if (subRes?.data?.success && subRes.data.subscription) {
                setSubscription(subRes.data.subscription);
            }
            if (statsRes.data) {
                setStats(statsRes.data);
                const currentAgent = statsRes.data.agent || null;
                setAgent(currentAgent);

                const agentId = currentAgent?._id || currentAgent?.id;
                if (agentId) {
                    try {
                        const analyticsRes = await API.get(`/dashboard/chat-analytics/${agentId}`);
                        if (analyticsRes.data && analyticsRes.data.sessions) {
                            setAnalyticsSessions(analyticsRes.data.sessions);
                        }
                    } catch (analyticsErr) {
                        console.warn('Analytics fetch failed:', analyticsErr);
                    }
                }
            }

            if (setupsRes.data) {
                const setupsArray =
                    setupsRes.data.setups ||
                    setupsRes.data.recentSetups ||
                    (Array.isArray(setupsRes.data) ? setupsRes.data : []);
                setRecentSetups(setupsArray);
            }
        } catch (err) {
            console.error('Failed to load dashboard data:', err);
            toast.error('Failed to load dashboard information.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/authentication';
    };

    const handleViewHistory = async (visitorId) => {
        try {
            const res = await API.get(`/dashboard/lead-history/${visitorId}`);
            if (res.data && res.data.lead) {
                toast.info(`Lead History loaded for: ${res.data.lead.name || visitorId}`);
            }
        } catch (err) {
            toast.error('Could not load chat history for this visitor.');
        }
    };

    if (loading && !stats.totalDatabasesCount) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
                <Loader2 className="w-8 h-8 animate-spin text-sky-500 mr-2" />
                <span className="text-sm font-semibold">Loading Enterprise Dashboard...</span>
            </div>
        );
    }


const effectivePlanStatus = agent?.planStatus || subscription?.planStatus;
    const activePlanType = agent?.planType || subscription?.planType || userData?.planType || 'free';
    const displayPlanName = `${String(activePlanType).toUpperCase()} Plan`;
    const planExpiryDate =
        agent?.planExpiresAt ||
        agent?.planEndDate ||
        subscription?.planExpiresAt ||
        subscription?.expiresAt ||
        null;

    const baseLimit = Number(agent?.usageLimit) || 0;
    const carryOver = Number(agent?.carryOverChats) || 0;
    const isUnlimitedPlan = activePlanType === 'enterprise' && baseLimit <= 0;

    const totalQuota = isUnlimitedPlan ? 'Unlimited' : baseLimit + carryOver;
    const usedQuota = isUnlimitedPlan ? null : Number(agent?.messagesUsed) || 0;
    const remainingQuota = isUnlimitedPlan
        ? null
        : Math.max(0, (baseLimit + carryOver) - (Number(agent?.messagesUsed) || 0));  
    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            {/* Sidebar Component: locks only on 30-day expiry or pending_approval */}
            <Sidebar
                planStatus={effectivePlanStatus}
                subscription={subscription}
                toggleDarkMode={toggleDarkMode}
                isDarkMode={isDarkMode}
                planType={agent?.planType}
            />

            {/* Main Content Area */}
            <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full space-y-6">
                <TopAlertBanner
                    planStatus={effectivePlanStatus}
                    pendingPaymentDetails={agent?.pendingPaymentDetails}
                    broadcast={activeSystemBroadcast}
                />

                {/* Clean Subscription & Due Date Header */}
                <DashboardHeader
                    businessName={agent?.businessName || agent?.agentName || userData?.businessName || userName}
                    planName={displayPlanName}
                    expiresAt={planExpiryDate}
                    validityDays={30}
                    totalQuota={totalQuota}
                    usedQuota={usedQuota}
                    remainingQuota={remainingQuota}
                    onPayClick={() => navigate('/dashboard/plans')}
                />
                {/* Outlet passes context (including live subscription) to all nested child routes */}
                <Outlet
                    context={{
                        stats,
                        recentSetups,
                        agent,
                        subscription,
                        analyticsSessions,
                        fetchDashboardData,
                        handleLogout,
                        handleViewHistory,
                        userName,
                        remainingQuota
                    }}
                />
            </main>
        </div>
    );
}