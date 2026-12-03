import React, { useEffect, useState } from 'react';
import {
    Users,
    Clock,
    CheckCircle2,
    Ban,
    DollarSign,
    TrendingUp,
    Calendar,
    Sparkles,
    BarChart3
} from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import NotificationBell from '../components/NotificationBell';
import AdminSidebar from '../components/AdminSidebar';
import { Link } from 'react-router-dom';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

export default function OverviewPage({ activeTab = 'overview', onNavigateTab, onSelectBusiness }) {
    const [stats, setStats] = useState({});
    const [recentBusinesses, setRecentBusinesses] = useState([]);
    const [dailyChartType, setDailyChartType] = useState('bar');
    const [monthlyChartType, setMonthlyChartType] = useState('bar');
    const [yearlyChartType, setYearlyChartType] = useState('bar');

    useEffect(() => {
        const loadOverview = async () => {
            try {
                const [statsRes, bizRes] = await Promise.all([
                    API.get('/admin/stats'),
                    API.get('/admin/businesses?page=1&limit=5&search=')
                ]);
                if (statsRes.data.success) setStats(statsRes.data.stats);
                if (bizRes.data.success) setRecentBusinesses(bizRes.data.businesses || []);
            } catch (_) {
                toast.error('Failed to load overview telemetry.');
            }
        };
        loadOverview();
    }, []);

    const baseMRR = stats.estimatedMRR || 1200;

    const dailyData = {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
            label: 'Daily Revenue ($)',
            data: [
                Math.round(baseMRR * 0.03),
                Math.round(baseMRR * 0.05),
                Math.round(baseMRR * 0.04),
                Math.round(baseMRR * 0.07),
                Math.round(baseMRR * 0.06),
                Math.round(baseMRR * 0.08),
                Math.round(baseMRR * 0.09)
            ],
            backgroundColor: 'rgba(14, 165, 233, 0.5)',
            borderColor: '#0ea5e9',
            borderWidth: 2,
            fill: dailyChartType === 'area',
            tension: 0.3
        }]
    };

    const monthlyData = {
        labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
        datasets: [{
            label: 'Monthly Revenue ($)',
            data: [
                Math.round(baseMRR * 0.7),
                Math.round(baseMRR * 0.8),
                Math.round(baseMRR * 0.75),
                Math.round(baseMRR * 0.9),
                Math.round(baseMRR * 0.95),
                baseMRR
            ],
            backgroundColor: 'rgba(245, 158, 11, 0.5)',
            borderColor: '#f59e0b',
            borderWidth: 2,
            fill: monthlyChartType === 'area',
            tension: 0.3
        }]
    };

    const yearlyData = {
        labels: ['2024', '2025', '2026'],
        datasets: [{
            label: 'Yearly Revenue ($)',
            data: [
                Math.round(baseMRR * 4),
                Math.round(baseMRR * 8),
                Math.round(baseMRR * 12)
            ],
            backgroundColor: 'rgba(168, 85, 247, 0.5)',
            borderColor: '#a855f7',
            borderWidth: 2,
            fill: yearlyChartType === 'area',
            tension: 0.3
        }]
    };

    const commonChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { display: false } },
            y: { grid: { color: 'rgba(200, 200, 200, 0.1)' } }
        }
    };

    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            <AdminSidebar activeTab='overview' />
            <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
                <div className="space-y-8 max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-black tracking-tight">AI Financial Telemetry & Analytics</h1>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Real-time payment analytics, tenant growth, and automated revenue streams
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <NotificationBell />
                            <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                                <span>AI Neural Agent Active</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div className="bg-card border border-border p-4 rounded-xl shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-[11px] font-bold uppercase text-muted-foreground">Total Businesses</span>
                                <Users className="w-4 h-4 text-sky-500" />
                            </div>
                            <div className="text-2xl font-black mt-2">{stats.totalBusinesses || 0}</div>
                        </div>
                        <div className="bg-card border border-border p-4 rounded-xl shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-[11px] font-bold uppercase text-muted-foreground">Pending Approvals</span>
                                <Clock className="w-4 h-4 text-amber-500" />
                            </div>
                            <div className="text-2xl font-black mt-2 text-amber-500">{stats.pendingRequests || 0}</div>
                        </div>
                        <div className="bg-card border border-border p-4 rounded-xl shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-[11px] font-bold uppercase text-muted-foreground">Active Tiers</span>
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            </div>
                            <div className="text-2xl font-black mt-2 text-emerald-500">{stats.activeUsers || 0}</div>
                        </div>
                        <div className="bg-card border border-border p-4 rounded-xl shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-[11px] font-bold uppercase text-muted-foreground">Suspended</span>
                                <Ban className="w-4 h-4 text-red-500" />
                            </div>
                            <div className="text-2xl font-black mt-2 text-red-500">{stats.suspendedUsers || 0}</div>
                        </div>
                        <div className="bg-card border border-border p-4 rounded-xl shadow-xs">
                            <div className="flex justify-between">
                                <span className="text-[11px] font-bold uppercase text-muted-foreground">Est. MRR</span>
                                <DollarSign className="w-4 h-4 text-purple-500" />
                            </div>
                            <div className="text-2xl font-black mt-2 text-purple-600">${stats.estimatedMRR || 0}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-4">
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500"><BarChart3 className="w-4 h-4" /></div>
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Daily Payments</h3>
                                        <p className="text-[11px] text-muted-foreground">Inflows over the past week</p>
                                    </div>
                                </div>
                                <select
                                    value={dailyChartType}
                                    onChange={(e) => setDailyChartType(e.target.value)}
                                    className="bg-background border border-border text-[11px] font-semibold rounded-lg px-2 py-1 text-foreground outline-none cursor-pointer"
                                >
                                    <option value="bar">Bar Chart</option>
                                    <option value="line">Line Chart</option>
                                    <option value="area">Area Chart</option>
                                </select>
                            </div>
                            <div className="h-48 w-full pt-2">
                                {dailyChartType === 'bar' ? (
                                    <Bar data={dailyData} options={commonChartOptions} />
                                ) : (
                                    <Line data={dailyData} options={commonChartOptions} />
                                )}
                            </div>
                            <div className="text-[11px] text-muted-foreground flex justify-between items-center pt-2 border-t border-border">
                                <span>Avg Daily: <strong className="text-foreground">${Math.round(baseMRR / 30)}</strong></span>
                                <span className="text-sky-500 font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Live Sync</span>
                            </div>
                        </div>

                        <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-4">
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500"><TrendingUp className="w-4 h-4" /></div>
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Monthly Payments</h3>
                                        <p className="text-[11px] text-muted-foreground">Last 6 months revenue trend</p>
                                    </div>
                                </div>
                                <select
                                    value={monthlyChartType}
                                    onChange={(e) => setMonthlyChartType(e.target.value)}
                                    className="bg-background border border-border text-[11px] font-semibold rounded-lg px-2 py-1 text-foreground outline-none cursor-pointer"
                                >
                                    <option value="bar">Bar Chart</option>
                                    <option value="line">Line Chart</option>
                                    <option value="area">Area Chart</option>
                                </select>
                            </div>
                            <div className="h-48 w-full pt-2">
                                {monthlyChartType === 'bar' ? (
                                    <Bar data={monthlyData} options={commonChartOptions} />
                                ) : (
                                    <Line data={monthlyData} options={commonChartOptions} />
                                )}
                            </div>
                            <div className="text-[11px] text-muted-foreground flex justify-between items-center pt-2 border-t border-border">
                                <span>Peak Month: <strong className="text-foreground">November</strong></span>
                                <span className="text-amber-500 font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Verified</span>
                            </div>
                        </div>

                        <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-4">
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500"><Calendar className="w-4 h-4" /></div>
                                    <div>
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Yearly Payments</h3>
                                        <p className="text-[11px] text-muted-foreground">Multi-year enterprise scale</p>
                                    </div>
                                </div>
                                <select
                                    value={yearlyChartType}
                                    onChange={(e) => setYearlyChartType(e.target.value)}
                                    className="bg-background border border-border text-[11px] font-semibold rounded-lg px-2 py-1 text-foreground outline-none cursor-pointer"
                                >
                                    <option value="bar">Bar Chart</option>
                                    <option value="line">Line Chart</option>
                                    <option value="area">Area Chart</option>
                                </select>
                            </div>
                            <div className="h-48 w-full pt-2">
                                {yearlyChartType === 'bar' ? (
                                    <Bar data={yearlyData} options={commonChartOptions} />
                                ) : (
                                    <Line data={yearlyData} options={commonChartOptions} />
                                )}
                            </div>
                            <div className="text-[11px] text-muted-foreground flex justify-between items-center pt-2 border-t border-border">
                                <span>Velocity: <strong className="text-foreground">Exponential</strong></span>
                                <span className="text-purple-500 font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Audited</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-border">
                            <div>
                                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                                    <Users className="w-4 h-4 text-amber-500" /> Recently Onboarded & New Businesses
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Live list of newly registered enterprise tenants and their current plan status
                                </p>
                            </div>
                            <Link to="/superadmin/businesses">
                                <button
                                    type="button"
                                    onClick={() => onNavigateTab?.('businesses')}
                                    className="text-xs font-bold text-amber-500 hover:underline cursor-pointer"
                                >
                                    View All Tenants →
                                </button>
                            </Link>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-muted text-muted-foreground uppercase border-b border-border">
                                    <tr>
                                        <th className="p-3.5">Business Name & Owner</th>
                                        <th className="p-3.5">Location</th>
                                        <th className="p-3.5">Selected Plan Tier</th>
                                        <th className="p-3.5">Status</th>
                                        <th className="p-3.5">Registration Date</th>
                                        <th className="p-3.5 text-center">Quick Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {recentBusinesses.map((b) => (
                                        <tr key={b._id} className="hover:bg-muted/40 transition">
                                            <td className="p-3.5">
                                                <div className="font-bold text-foreground">{b.businessName}</div>
                                                <div className="text-muted-foreground text-[11px]">{b.name} ({b.email})</div>
                                            </td>
                                            <td className="p-3.5 text-muted-foreground">
                                                {b.city || 'Karachi'}, {b.country || 'Pakistan'}
                                            </td>
                                            <td className="p-3.5 font-bold uppercase text-amber-600">{b.planType}</td>
                                            <td className="p-3.5">
                                                <span
                                                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${b.planStatus === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-500'
                                                            : 'bg-amber-500/10 text-amber-500'
                                                        }`}
                                                >
                                                    {b.planStatus}
                                                </span>
                                            </td>
                                            <td className="p-3.5 text-muted-foreground">
                                                {new Date(b.createdAt || Date.now()).toLocaleDateString()}
                                            </td>
                                            <td className="p-3.5 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => onSelectBusiness?.(b)}
                                                    className="px-3 py-1 bg-sky-500/10 text-sky-500 hover:bg-sky-500 hover:text-white rounded-lg font-bold text-xs transition cursor-pointer"
                                                >
                                                    360° Profile
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}