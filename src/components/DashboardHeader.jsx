import React from 'react';
import { CalendarClock, Clock, CreditCard, MessageSquare } from 'lucide-react';

function getDaysRemaining(expiryDateStr, fallbackDays = 30) {
    if (!expiryDateStr) return fallbackDays;
    const target = new Date(expiryDateStr).getTime();
    if (Number.isNaN(target)) return fallbackDays;
    const diffMs = target - Date.now();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function formatDueDate(expiryDateStr, daysLeft) {
    if (expiryDateStr) {
        const d = new Date(expiryDateStr);
        if (!Number.isNaN(d.getTime())) {
            return d.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        }
    }
    const due = new Date(Date.now() + daysLeft * 24 * 60 * 60 * 1000);
    return due.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function formatQuotaLabel(totalQuota, usedQuota, remainingQuota) {
    const hasTotal = totalQuota !== null && totalQuota !== undefined && totalQuota !== '';
    if (!hasTotal) return null;

    const totalNum = Number(totalQuota);
    const formattedTotal = Number.isNaN(totalNum)
        ? String(totalQuota)
        : totalNum.toLocaleString();

    if (remainingQuota !== null && remainingQuota !== undefined && remainingQuota !== '') {
        const remNum = Number(remainingQuota);
        const formattedRem = Number.isNaN(remNum)
            ? String(remainingQuota)
            : remNum.toLocaleString();
        return `Quota: ${formattedRem} / ${formattedTotal}`;
    }

    if (usedQuota !== null && usedQuota !== undefined && usedQuota !== '') {
        const usedNum = Number(usedQuota);
        const formattedUsed = Number.isNaN(usedNum)
            ? String(usedQuota)
            : usedNum.toLocaleString();
        return `Quota: ${formattedUsed} / ${formattedTotal}`;
    }

    return `Total Quota: ${formattedTotal}`;
}

export default function DashboardHeader({
    businessName = 'Workspace',
    planName = 'Active Plan',
    expiresAt = null,
    validityDays = 30,
    totalQuota = null,
    usedQuota = null,
    remainingQuota = null,
    onPayClick
}) {
    const daysLeft = getDaysRemaining(expiresAt, validityDays);
    const nextPayDate = formatDueDate(expiresAt, daysLeft);
    const showPayNow = daysLeft <= 5 && typeof onPayClick === 'function';
    const quotaText = formatQuotaLabel(totalQuota, usedQuota, remainingQuota);
    
    return (
        <header className="w-full bg-white border border-gray-200 rounded-xl px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-2xs">
            {/* Left: Clean Workspace Identity */}
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {String(businessName || 'W').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                    <h1 className="text-sm sm:text-base font-bold text-gray-900 truncate">
                        {businessName}
                    </h1>
                    <p className="text-xs text-gray-500 truncate">{planName}</p>
                </div>
            </div>

            {/* Right: Quota + Remaining Days + Next Pay Date + Conditional Pay Now */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {quotaText && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50/70 text-emerald-900 border border-emerald-200/80">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{quotaText}</span>
                    </div>
                )}

                <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        showPayNow
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-gray-50 text-gray-800 border-gray-200'
                    }`}
                >
                    <Clock
                        className={`w-3.5 h-3.5 ${
                            showPayNow ? 'text-amber-600' : 'text-emerald-700'
                        }`}
                    />
                    <span>
                        {daysLeft} {daysLeft === 1 ? 'day' : 'days'} remaining
                    </span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-50 text-gray-800 border border-gray-200">
                    <CalendarClock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Next pay: {nextPayDate}</span>
                </div>

                {showPayNow && (
                    <button
                        type="button"
                        onClick={onPayClick}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer transition"
                    >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay Now</span>
                    </button>
                )}
            </div>
        </header>
    );
}