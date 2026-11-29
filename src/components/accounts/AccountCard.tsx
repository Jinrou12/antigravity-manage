import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRightLeft, RefreshCw, Info, Lock, Ban, Clock, Repeat2 } from 'lucide-react';
import { Account, ActiveClientsStatus, getAccountTier } from '../../types/account';
import { cn } from '../../utils/cn';
import { useTranslation } from 'react-i18next';
import { useConfigStore } from '../../stores/useConfigStore';
import { usePedalModeStore } from '../../stores/usePedalModeStore';
import { GroupQuotaCard } from './GroupQuotaCard';
import { getValidationBlockedStatusLabel } from './accountValidationStatus';
import { getLiveLimitForModel } from '../../utils/liveLimit';
import { getGroupQuotaSummaries } from '../../utils/quotaDisplay';
import { isValidationBlockActive } from '../../utils/accountStatus';
import { isFlagshipModel } from '../../utils/modelCategory';

interface AccountCardProps {
    account: Account;
    selected: boolean;
    onSelect: () => void;
    isCurrent: boolean;
    activeClients?: ActiveClientsStatus;
    isRefreshing: boolean;
    isSwitching?: boolean;
    onSwitch: (targetIde?: string) => void;
    onRefresh: () => void;
    onViewDevice: () => void;
    onViewDetails: () => void;
    onExport: () => void;
    onDelete: () => void;
    onToggleProxy: () => void;
    onWarmup?: () => void;
    onUpdateLabel?: (label: string) => void;
    onViewError: () => void;
}

function AccountCard({ account, selected, onSelect, isCurrent: propIsCurrent, activeClients, isRefreshing, isSwitching = false, onSwitch, onRefresh, onViewDetails, onViewError }: AccountCardProps) {
    const { t } = useTranslation();
    const { config } = useConfigStore();
    const { active: isPedalActive, targetAccountIds } = usePedalModeStore();
    const isPedaling = isPedalActive && targetAccountIds.includes(account.id);
    const isDisabled = Boolean(account.disabled);
    const isBanned = Boolean(account.banned);
    const isValidationBlocked = isValidationBlockActive(account);
    const validationBlockedLabel = getValidationBlockedStatusLabel(account.validation_blocked_reason, t);

    const isClassic = activeClients?.classic_account_id === account.id;
    const isIde = activeClients?.ide_account_id === account.id;
    const isAgy = activeClients?.agy_account_id === account.id;
    const isAcp = activeClients?.acp_account_id === account.id;
    const isCurrent = propIsCurrent || isClassic || isIde || isAgy || isAcp;

    const tier = useMemo(() => getAccountTier(account), [account]);
    const groupSummaries = useMemo(() => {
        return getGroupQuotaSummaries(account.quota?.quota_groups, account.quota?.models, tier);
    }, [account.quota?.quota_groups, account.quota?.models, tier]);

    const hasClaude55 = useMemo(() => {
        const supported = groupSummaries.flatMap(s => s.supportedModels || []);
        return supported.some(m => m.includes('5-5') || m.includes('5.5'));
    }, [groupSummaries]);

    const isGroupProtected = (key: 'gemini' | 'claude' | 'argon') => {
        if (!config?.quota_protection?.enabled) return false;
        if (!account.protected_models || account.protected_models.length === 0) return false;
        if (key === 'argon') {
            return account.protected_models.some(isFlagshipModel);
        }
        if (key === 'gemini') {
            return account.protected_models.some(m => m.toLowerCase().startsWith('gemini') && !isFlagshipModel(m));
        } else {
            return account.protected_models.some(m => m.toLowerCase().startsWith('claude') || m.toLowerCase().startsWith('gpt'));
        }
    };

    return (
        <motion.div
            whileHover={{ y: -2 }}
            transition={{ duration: 0.15 }}
            className={cn(
                "flex flex-col p-2.5 rounded-xl border transition-all hover:shadow-md min-w-0",
                isPedaling
                    ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-500/50 ring-2 ring-amber-400/60 shadow-xs"
                    : (isCurrent
                        ? "bg-blue-50/30 border-blue-200 dark:bg-blue-900/10 dark:border-blue-900/30"
                        : "bg-white dark:bg-base-100 border-gray-200 dark:border-base-300"),
                (isRefreshing || isDisabled) && "opacity-70"
            )}
        >

            {/* Header: Checkbox + Email */}
            <div className="flex-none flex items-center gap-1.5 mb-2">
                <input
                    type="checkbox"
                    className="checkbox checkbox-xs rounded border-2 border-gray-400 dark:border-gray-500 checked:border-blue-600 checked:bg-blue-600 [--chkbg:theme(colors.blue.600)] [--chkfg:white]"
                    checked={selected}
                    onChange={() => onSelect()}
                    onClick={(e) => e.stopPropagation()}
                />
                <h3 className={cn(
                    "font-semibold text-xs truncate flex-1 min-w-0",
                    isCurrent ? "text-blue-700 dark:text-blue-400" : "text-gray-900 dark:text-base-content"
                )} title={account.email}>
                    {account.email}
                </h3>
            </div>

            {/* 配额展示 (聚焦 Claude 与 Neon/Argon) */}
            <div className="flex-1 mb-2 overflow-y-auto scrollbar-none">
                {isDisabled || isBanned || account.quota?.is_forbidden || isValidationBlocked ? (
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 h-full py-2.5 text-center">
                        <div className={cn(
                            "flex items-center gap-1.5",
                            isValidationBlocked && !isBanned ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400"
                        )}>
                            {isValidationBlocked && !isBanned ? <Clock className="w-4 h-4" /> : (isBanned ? <Ban className="w-4 h-4" /> : (isDisabled ? <Ban className="w-4 h-4" /> : <Lock className="w-4 h-4" />))}
                            <span className="text-[11px] font-bold">
                                {isValidationBlocked && !isBanned ? validationBlockedLabel : (isBanned ? t('accounts.banned_msg', '账号已被上游封禁，已停止自动刷新') : (isDisabled ? t('accounts.status.disabled') : t('accounts.forbidden_msg')))}
                            </span>
                        </div>
                        <div className={cn(
                            "w-px h-3 hidden sm:block",
                            isValidationBlocked && !isBanned ? "bg-amber-200 dark:bg-amber-800/50" : "bg-red-200 dark:bg-red-800/50"
                        )} />
                        <button
                            onClick={(e) => { e.stopPropagation(); onViewError(); }}
                            className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-medium"
                        >
                            {t('accounts.view_error')}
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-1.5 content-start">
                        {(() => {
                            const claude = groupSummaries.find(s => s.key === 'claude');
                            if (!claude) return null;
                            const cleanClaudeSummary = {
                                ...claude,
                                dynamicLabel: hasClaude55
                                    ? 'Claude 5.5'
                                    : (claude.dynamicLabel?.replace(/\s*\/\s*GPT/i, '') || 'Claude'),
                                fiveHour: claude.fiveHour
                                    ? {
                                        ...claude.fiveHour,
                                        percentage: claude.isWeeklyExhausted ? 0 : claude.fiveHour.percentage,
                                        resetTime: claude.isWeeklyExhausted && claude.weekly?.resetTime
                                            ? claude.weekly.resetTime
                                            : claude.fiveHour.resetTime,
                                    }
                                    : undefined,
                                weekly: claude.fiveHour !== undefined ? undefined : claude.weekly,
                            };
                            return (
                                <div className="w-full">
                                    <GroupQuotaCard
                                        summary={cleanClaudeSummary}
                                        isProtected={isGroupProtected('claude')}
                                        liveLimit={getLiveLimitForModel(account, 'claude')}
                                        fullWidth
                                        compact
                                    />
                                </div>
                            );
                        })()}
                        {(() => {
                            const argon = groupSummaries.find(s => s.key === 'argon');
                            const gemini = groupSummaries.find(s => s.key === 'gemini');
                            const target = argon ?? gemini;
                            if (!target) return null;
                            const isDedicatedArgon = Boolean(argon);
                            const supported = target.supportedModels || [];
                            const hasNeon = supported.some(m => m.toLowerCase().includes('neon'));
                            const hasArgonModel = supported.some(m => m.toLowerCase().includes('argon'));
                            const cleanGeminiSummary = {
                                ...target,
                                dynamicLabel: isDedicatedArgon
                                    ? (target.dynamicLabel || 'Gemini 4 Neon')
                                    : hasNeon
                                        ? 'Gemini 4 Neon'
                                        : hasArgonModel
                                            ? 'Gemini 4 Argon'
                                            : (target.dynamicLabel || 'Gemini'),
                                fiveHour: target.fiveHour
                                    ? {
                                        ...target.fiveHour,
                                        percentage: target.isWeeklyExhausted ? 0 : target.fiveHour.percentage,
                                        resetTime: target.isWeeklyExhausted && target.weekly?.resetTime
                                            ? target.weekly.resetTime
                                            : target.fiveHour.resetTime,
                                    }
                                    : undefined,
                                weekly: target.fiveHour !== undefined ? undefined : target.weekly,
                            };
                            return (
                                <div className="w-full">
                                    <GroupQuotaCard
                                        summary={cleanGeminiSummary}
                                        isProtected={isDedicatedArgon ? isGroupProtected('argon') : isGroupProtected('gemini')}
                                        liveLimit={
                                            getLiveLimitForModel(account, 'gemini-4-neon') ||
                                            getLiveLimitForModel(account, 'gemini-4-argon') ||
                                            getLiveLimitForModel(account, 'gemini-pro')
                                        }
                                        fullWidth
                                        compact
                                    />
                                </div>
                            );
                        })()}
                    </div>
                )}
            </div>

            {/* Footer: Actions Only (Details, Switch Classic, Switch IDE, Refresh) */}
            <div className="flex-none flex items-center justify-center pt-1.5 pb-0.5 border-t border-gray-100 dark:border-base-200">
                <div className="flex items-center justify-center gap-1.5 w-full">
                    <button
                        className="p-1 text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/30 rounded-lg transition-all"
                        onClick={(e) => { e.stopPropagation(); onViewDetails(); }}
                        title={t('common.details')}
                    >
                        <Info className="w-3.5 h-3.5" />
                    </button>
                    <button
                        className={cn(
                            "p-1 rounded-lg transition-all",
                            (isSwitching || isDisabled || isBanned)
                                ? "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/10 cursor-not-allowed"
                                : isClassic
                                    ? "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/30"
                                    : "text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                        )}
                        onClick={(e) => { e.stopPropagation(); onSwitch('classic'); }}
                        title={isDisabled ? t('accounts.disabled_tooltip') : (isSwitching ? t('common.loading') : t('accounts.switch_to_classic', '切换到 Antigravity (经典版)'))}
                        disabled={isSwitching || isDisabled || isBanned}
                    >
                        <ArrowRightLeft className={`w-3.5 h-3.5 ${isSwitching ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                        className={cn(
                            "p-1 rounded-lg transition-all",
                            (isSwitching || isDisabled || isBanned)
                                ? "text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-900/10 cursor-not-allowed"
                                : isIde
                                    ? "text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-900/30"
                                    : "text-gray-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/30"
                        )}
                        onClick={(e) => { e.stopPropagation(); onSwitch('ide'); }}
                        title={isDisabled ? t('accounts.disabled_tooltip') : (isSwitching ? t('common.loading') : t('accounts.switch_to_ide', '切换到 Antigravity IDE'))}
                        disabled={isSwitching || isDisabled || isBanned}
                    >
                        <Repeat2 className={`w-3.5 h-3.5 ${isSwitching ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                        className={`p-1 rounded-lg transition-all ${isRefreshing
                            ? 'text-green-600 bg-green-50 dark:bg-green-900/20'
                            : 'text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'}`}
                        onClick={(e) => { e.stopPropagation(); onRefresh(); }}
                        disabled={isRefreshing || isDisabled}
                        title={isDisabled ? t('accounts.disabled_tooltip') : t('common.refresh')}
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>
        </motion.div>
    );
}

export default AccountCard;
