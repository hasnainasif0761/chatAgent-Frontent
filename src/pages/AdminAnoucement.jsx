import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';
import AdminSidebar from '../components/AdminSidebar';

export default function AnnouncementsPage({activeTab}) {
    const [announcementText, setAnnouncementText] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleBroadcast = async (e) => {
        e.preventDefault();
        if (!announcementText.trim()) return;
        try {
            setSubmitting(true);
            const res = await API.post('/admin/broadcast', { message: announcementText });
            if (res.data.success) {
                toast.success(res.data.message);
                setAnnouncementText('');
            }
        } catch (_) {
            toast.error('Failed to publish broadcast.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            <AdminSidebar activeTab='announcements'/>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
        <div className="space-y-6 max-w-3xl mx-auto">
            <div>
                <h1 className="text-2xl font-black tracking-tight">System Global Announcement Broadcast</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                    Publish maintenance alerts or update messages across all user dashboards
                </p>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-xs space-y-4">
                <form onSubmit={handleBroadcast} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                            Announcement Banner Content
                        </label>
                        <textarea
                            rows="4"
                            value={announcementText}
                            onChange={(e) => setAnnouncementText(e.target.value)}
                            placeholder="e.g., Scheduled system maintenance on Sunday at 2:00 AM UTC..."
                            required
                            className="w-full bg-background border border-border rounded-xl p-3 text-xs text-foreground outline-none focus:ring-1 focus:ring-amber-500"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                        <Send className="w-4 h-4" />
                        <span>{submitting ? 'Publishing...' : 'Broadcast Announcement Now'}</span>
                    </button>
                </form>
            </div>
        </div>
        </main>
        </div>
    );
}