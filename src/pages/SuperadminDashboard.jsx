import React, { useState } from 'react';

import AdminOverview from './AdminOverview'
import AdminBusinessDetail from './AdminBusinessDetail'
import AdminAnnouncement from './AdminAnoucement'

export default function SuperadminDashboard({ defaultTab = 'overview' }) {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [quickProfileBusiness, setQuickProfileBusiness] = useState(null);

    const handleOpenBusinessInTab = (business) => {
        setQuickProfileBusiness(business);
        setActiveTab('businesses');
    };
    return (
        <div className="flex min-h-screen bg-background text-foreground font-sans">
            <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
                {activeTab === 'overview' && (
                    <AdminOverview
                        activeTab={activeTab}
                        onNavigateTab={setActiveTab}
                        onSelectBusiness={handleOpenBusinessInTab}
                    />
                )}
                {activeTab === 'businesses' && (
                    <AdminBusinessDetail
                         activeTab={activeTab} setActiveTab={setActiveTab} 
                        initialSelectedBusiness={quickProfileBusiness}
                        onClearInitialBusiness={() => setQuickProfileBusiness(null)}
                    />
                )}
                {activeTab === 'announcements' && <AdminAnnouncement  activeTab={activeTab} setActiveTab={setActiveTab}  />}
            </main>
        </div>
    );
}