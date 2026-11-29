import { Clock, Lock, Sparkles } from 'lucide-react';
import { Gemini } from '@lobehub/icons';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import { getQuotaColor, formatTimeRemaining, getTimeRemainingColor } from '../../utils/format';
import type { GroupQuotaSummary } from '../../utils/quotaDisplay';
import type { LiveLimitStatus } from '../../types/account';
import { getLiveLimitState } from '../../utils/liveLimit';

interface GroupQuotaCardProps {
    summary: GroupQuotaSummary;
    liveLimit?: LiveLimitStatus;
    isProtected?: boolean;
    compact?: boolean;
    fullWidth?: boolean;
    large?: boolean;
}

export function GroupQuotaCard({ summary, liveLimit, isProtected, compact, fullWidth, large }: GroupQuotaCardProps) {
    const { t } = useTranslation();
    const liveState = getLiveLimitState(liveLimit);
    const isUnavailable = liveState.isActive || summary.isWeeklyExhausted;

    const fiveHour = summary.fiveHour;
    const weekly = summary.weekly;
    const fiveHourPercentage = fiveHour?.percentage ?? 0;
    const weeklyPercentage = weekly?.percentage ?? 0;

    const label = summary.dynamicLabel || (
        summary.key === 'gemini'
            ? 'Gemini'
            : summary.key === 'argon'
                ? (fullWidth ? 'Gemini 4 Neon' : 'G4 Neon')
                : 'Claude / GPT'
    );
    const isMultiBucket = fiveHour !== undefined && weekly !== undefined;
    // 当上方已有 5H 展示完整 label 时，下方周配额条采用紧凑前缀，彻底避免横向截断
    const weeklyLabel = isMultiBucket
        ? (summary.key === 'gemini' ? 'Gemini' : summary.key === 'claude' ? (fullWidth ? label : 'Claude') : label)
        : label;

    const formatTooltip = (windowType: '5h' | 'weekly') => {
        const windowLabel = windowType === '5h' ? '5H' : t('accounts.quota_window_weekly_short', '周配额');
        const titleLine = `${label} (${windowLabel})`;
        const currentPercentage = windowType === '5h' ? fiveHourPercentage : weeklyPercentage;
        const pctLine = t('accounts.remaining_quota', '剩余配额: {{percentage}}%', { percentage: currentPercentage });
        const resetTime = windowType === '5h' ? fiveHour?.resetTime : weekly?.resetTime;
        const timeLine = resetTime
            ? t('accounts.reset_in', '重置: {{time}}', { time: formatTimeRemaining(resetTime) })
            : '';
        const models = summary.supportedModels && summary.supportedModels.length > 0
            ? `\n${t('accounts.supported_official_models', '支持官方模型 ({{count}}个):', { count: summary.supportedModels.length })}\n• ${summary.supportedModels.join('\n• ')}`
            : '';
        return [titleLine, pctLine, timeLine].filter(Boolean).join(' | ') + models;
    };
    const Icon = summary.key === 'gemini' || summary.key === 'argon' ? Gemini.Color : Sparkles;

    const getBgColorClass = (p: number) => {
        const color = getQuotaColor(p);
        switch (color) {
            case 'success': return 'bg-emerald-500';
            case 'warning': return 'bg-amber-500';
            case 'error': return 'bg-rose-500';
            default: return 'bg-gray-500';
        }
    };

    const getTextColorClass = (p: number) => {
        const color = getQuotaColor(p);
        switch (color) {
            case 'success': return 'text-emerald-600 dark:text-emerald-400';
            case 'warning': return 'text-amber-600 dark:text-amber-400';
            case 'error': return 'text-rose-600 dark:text-rose-400';
            default: return 'text-gray-500';
        }
    };

    const getTimeColorClass = (time?: string) => {
        if (!time) return 'text-gray-300 dark:text-gray-600';
        const color = getTimeRemainingColor(time);
        switch (color) {
            case 'success': return 'text-emerald-600 dark:text-emerald-400';
            case 'warning': return 'text-amber-600 dark:text-amber-400';
            default: return 'text-blue-600 dark:text-blue-400';
        }
    };

    return (
        <div className={cn("flex flex-col min-w-0", large ? "gap-1.5" : "gap-1")}>
            {/* 5H 滑动配额胶囊条 (仅当 5H 存在时渲染) */}
            {fiveHour !== undefined && (
                compact ? (
                    <div
                        className={cn(
                            "relative flex flex-col justify-center overflow-hidden border border-gray-100/50 dark:border-white/5 bg-gray-50/30 dark:bg-white/5 group/quota transition-all px-2 pt-1.5 pb-2 rounded-lg",
                            isUnavailable && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30"
                        )}
                        title={summary.isWeeklyExhausted ? t('accounts.weekly_exhausted_tooltip') : formatTooltip('5h')}
                    >
                        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden">
                            <div
                                className={cn(
                                    "h-full transition-all duration-700 ease-out rounded-r-full",
                                    isUnavailable ? "bg-rose-500" : getBgColorClass(fiveHourPercentage)
                                )}
                                style={{ width: `${fiveHourPercentage}%` }}
                            />
                        </div>
                        <div className="relative z-10 w-full flex flex-col gap-0.5 font-mono leading-tight">
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                                <span className={cn(
                                    "flex-1 min-w-0 text-gray-700 dark:text-gray-200 font-bold truncate text-left flex items-center gap-1",
                                    isUnavailable && "text-rose-700 dark:text-rose-300"
                                )}>
                                    <Icon size={11} className="shrink-0" />
                                    <span className="truncate">{label}</span>
                                </span>
                                <span className={cn(
                                    "text-right transition-colors flex items-center justify-end gap-0.5 shrink-0 font-extrabold",
                                    isUnavailable ? "text-rose-700 dark:text-rose-300" : getTextColorClass(fiveHourPercentage)
                                )}>
                                    {isProtected && (
                                        <span title={t('accounts.quota_protected')}><Lock className="w-2.5 h-2.5 text-amber-500" /></span>
                                    )}
                                    {`${fiveHourPercentage}%`}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                                <span className="font-semibold text-gray-500 dark:text-gray-400 shrink-0">5H</span>
                                {fiveHour.resetTime ? (
                                    <span className={cn("flex items-center gap-0.5 font-medium transition-colors truncate", getTimeColorClass(fiveHour.resetTime))}>
                                        <Clock className="w-2.5 h-2.5 shrink-0" />
                                        {formatTimeRemaining(fiveHour.resetTime)}
                                    </span>
                                ) : (
                                    <span className="text-gray-400 dark:text-gray-500 italic">N/A</span>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                <div
                    className={cn(
                        "relative flex items-center overflow-hidden border border-gray-100/50 dark:border-white/5 bg-gray-50/30 dark:bg-white/5 group/quota transition-all",
                        large ? "h-[32px] px-2.5 rounded-lg" : "h-[22px] px-1.5 rounded-md",
                        isUnavailable && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30"
                    )}
                    title={summary.isWeeklyExhausted ? t('accounts.weekly_exhausted_tooltip') : formatTooltip('5h')}
                >
                    {/* Bottom Accent Progress Line */}
                    <div className={cn(
                        "absolute bottom-0 inset-x-0 bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden",
                        large ? "h-[4.5px]" : "h-[2.5px]"
                    )}>
                        <div
                            className={cn(
                                "h-full transition-all duration-700 ease-out rounded-r-full",
                                isUnavailable ? "bg-rose-500" : getBgColorClass(fiveHourPercentage)
                            )}
                            style={{ width: `${fiveHourPercentage}%` }}
                        />
                    </div>

                    {/* Content */}
                    <div className={cn(
                        "relative z-10 w-full flex items-center font-mono leading-none",
                        large ? "text-xs gap-2" : "text-[10px] gap-1.5"
                    )}>
                        {/* Title + Icon */}
                        <span className={cn(
                            "flex-1 min-w-0 text-gray-700 dark:text-gray-200 font-bold truncate text-left flex items-center",
                            large ? "gap-1.5" : "gap-1",
                            isUnavailable && "text-rose-700 dark:text-rose-300"
                        )}>
                            <Icon size={large ? 14 : 12} className="shrink-0" />
                            <span className="truncate">{label}</span>
                            <span className={cn(
                                "font-semibold text-gray-700 dark:text-gray-200 shrink-0",
                                large ? "text-[10.5px]" : "text-[9px]"
                            )}>5H</span>
                        </span>

                        {/* Reset Time */}
                        <div className={cn("flex justify-start shrink-0", large ? "w-[68px]" : "w-[58px]")}>
                            {fiveHour.resetTime ? (
                                <span className={cn("flex items-center gap-0.5 font-medium transition-colors truncate", getTimeColorClass(fiveHour.resetTime))}>
                                    <Clock className={cn("shrink-0", large ? "w-3 h-3" : "w-2.5 h-2.5")} />
                                    {formatTimeRemaining(fiveHour.resetTime)}
                                </span>
                            ) : (
                                <span className="text-gray-400 dark:text-gray-500 italic scale-90">N/A</span>
                            )}
                        </div>

                        {/* Percentage */}
                        <span className={cn(
                            "text-right transition-colors flex items-center justify-end gap-0.5 shrink-0",
                            large ? "w-[36px] font-extrabold" : "w-[28px] font-bold",
                            isUnavailable ? "text-rose-700 dark:text-rose-300" : getTextColorClass(fiveHourPercentage)
                        )}>
                            {isProtected && (
                                <span title={t('accounts.quota_protected')}><Lock className={cn("text-amber-500", large ? "w-3 h-3" : "w-2.5 h-2.5")} /></span>
                            )}
                            {`${fiveHourPercentage}%`}
                        </span>
                    </div>
                </div>
                )
            )}

            {/* 周配额胶囊条 */}
            {weekly && (
                compact ? (
                    <div
                        className={cn(
                            "relative flex flex-col justify-center overflow-hidden border border-gray-100/50 dark:border-white/5 bg-gray-50/30 dark:bg-white/5 group/quota transition-all px-2 pt-1.5 pb-2 rounded-lg",
                            summary.key === 'argon' && !isUnavailable && "border-indigo-300/50 dark:border-indigo-700/40 bg-indigo-50/25 dark:bg-indigo-950/25",
                            summary.isWeeklyExhausted && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30",
                            fiveHour === undefined && isUnavailable && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30"
                        )}
                        title={formatTooltip('weekly')}
                    >
                        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden">
                            <div
                                className={cn(
                                    "h-full transition-all duration-700 ease-out rounded-r-full",
                                    summary.isWeeklyExhausted ? "bg-rose-500" : getBgColorClass(weeklyPercentage)
                                )}
                                style={{ width: `${weeklyPercentage}%` }}
                            />
                        </div>
                        <div className="relative z-10 w-full flex flex-col gap-0.5 font-mono leading-tight">
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                                <span className={cn(
                                    "flex-1 min-w-0 text-gray-700 dark:text-gray-200 font-bold truncate text-left flex items-center gap-1",
                                    (summary.isWeeklyExhausted || (fiveHour === undefined && isUnavailable)) && "text-rose-700 dark:text-rose-300"
                                )}>
                                    <Icon size={11} className="shrink-0" />
                                    <span className="truncate">{weeklyLabel}</span>
                                </span>
                                <span className={cn(
                                    "text-right transition-colors flex items-center justify-end gap-0.5 shrink-0 font-extrabold",
                                    summary.isWeeklyExhausted ? "text-rose-700 dark:text-rose-300" : getTextColorClass(weeklyPercentage)
                                )}>
                                    {fiveHour === undefined && isProtected && (
                                        <span title={t('accounts.quota_protected')}><Lock className="w-2.5 h-2.5 text-amber-500" /></span>
                                    )}
                                    {`${weeklyPercentage}%`}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                                <span className="font-semibold text-gray-500 dark:text-gray-400 shrink-0 truncate">
                                    {t('accounts.quota_window_weekly_short', '周配额')}
                                </span>
                                {weekly.resetTime ? (
                                    <span className={cn("flex items-center gap-0.5 font-medium transition-colors truncate", getTimeColorClass(weekly.resetTime))}>
                                        <Clock className="w-2.5 h-2.5 shrink-0" />
                                        {formatTimeRemaining(weekly.resetTime)}
                                    </span>
                                ) : (
                                    <span className="text-gray-400 dark:text-gray-500 italic">N/A</span>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                <div
                    className={cn(
                        "relative flex items-center overflow-hidden border border-gray-100/50 dark:border-white/5 bg-gray-50/30 dark:bg-white/5 group/quota transition-all",
                        large ? "h-[32px] px-2.5 rounded-lg" : "h-[22px] px-1.5 rounded-md",
                        summary.key === 'argon' && !isUnavailable && "border-indigo-300/50 dark:border-indigo-700/40 bg-indigo-50/25 dark:bg-indigo-950/25",
                        summary.isWeeklyExhausted && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30",
                        fiveHour === undefined && isUnavailable && "border-rose-400/70 dark:border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 ring-rose-400/30"
                    )}
                    title={formatTooltip('weekly')}
                >
                    {/* Bottom Accent Progress Line */}
                    <div className={cn(
                        "absolute bottom-0 inset-x-0 bg-black/[0.06] dark:bg-white/[0.1] overflow-hidden",
                        large ? "h-[4.5px]" : "h-[2.5px]"
                    )}>
                        <div
                            className={cn(
                                "h-full transition-all duration-700 ease-out rounded-r-full",
                                summary.isWeeklyExhausted ? "bg-rose-500" : getBgColorClass(weeklyPercentage)
                            )}
                            style={{ width: `${weeklyPercentage}%` }}
                        />
                    </div>

                    {/* Content */}
                    <div className={cn(
                        "relative z-10 w-full flex items-center font-mono leading-none",
                        large ? "text-xs gap-2" : "text-[10px] gap-1.5"
                    )}>
                        <span className={cn(
                            "flex-1 min-w-0 text-gray-700 dark:text-gray-200 font-bold truncate text-left flex items-center",
                            large ? "gap-1.5" : "gap-1",
                            (summary.isWeeklyExhausted || (fiveHour === undefined && isUnavailable)) && "text-rose-700 dark:text-rose-300"
                        )}>
                            {/* 统一展示图标、分组名称与周配额标识 */}
                            <Icon size={large ? 14 : 12} className="shrink-0" />
                            <span className="truncate">{weeklyLabel}</span>
                            <span className={cn(
                                "font-semibold text-gray-700 dark:text-gray-200 shrink-0",
                                large ? "text-[10.5px]" : "text-[9px]"
                            )}>
                                {t('accounts.quota_window_weekly_short', '周配额')}
                            </span>
                            {weekly.cycleTokens !== undefined && weekly.cycleTokens !== null && weekly.cycleTokens > 0 && (
                                <span className={cn("font-medium text-gray-600 dark:text-gray-300 shrink-0", large ? "text-[10px]" : "text-[9px]")}
                                      title={t('accounts.weekly_tokens_tooltip')}>
                                    ({weekly.cycleTokens.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 })})
                                </span>
                            )}
                        </span>

                        {/* Weekly Reset Time */}
                        <div className={cn("flex justify-start shrink-0", large ? "w-[68px]" : "w-[58px]")}>
                            {weekly.resetTime ? (
                                <span className={cn("flex items-center gap-0.5 font-medium transition-colors truncate", getTimeColorClass(weekly.resetTime))}>
                                    <Clock className={cn("shrink-0", large ? "w-3 h-3" : "w-2.5 h-2.5")} />
                                    {formatTimeRemaining(weekly.resetTime)}
                                </span>
                            ) : (
                                <span className="text-gray-400 dark:text-gray-500 italic scale-90">N/A</span>
                            )}
                        </div>

                        {/* Percentage */}
                        <span className={cn(
                            "text-right transition-colors flex items-center justify-end gap-0.5 shrink-0",
                            large ? "w-[36px] font-extrabold" : "w-[28px] font-bold",
                            summary.isWeeklyExhausted ? "text-rose-700 dark:text-rose-300" : getTextColorClass(weeklyPercentage)
                        )}>
                            {fiveHour === undefined && isProtected && (
                                <span title={t('accounts.quota_protected')}><Lock className={cn("text-amber-500", large ? "w-3 h-3" : "w-2.5 h-2.5")} /></span>
                            )}
                            {weeklyPercentage}%
                        </span>
                    </div>
                </div>
                )
            )}

            {/* 如果两者都不存在（数据缺失），展示占位条 */}
            {fiveHour === undefined && !weekly && (
                <div className={cn(
                    "relative flex items-center overflow-hidden border border-gray-100/50 dark:border-white/5 bg-gray-50/30 dark:bg-white/5",
                    compact ? "h-[38px] px-2 rounded-lg" : (large ? "h-[32px] px-2.5 rounded-lg" : "h-[22px] px-1.5 rounded-md")
                )}>
                    <div className={cn(
                        "relative z-10 w-full flex items-center font-mono leading-none",
                        compact ? "text-[11px] gap-1" : (large ? "text-xs gap-2" : "text-[10px] gap-1.5")
                    )}>
                        <span className="flex-1 min-w-0 text-gray-700 dark:text-gray-200 font-bold truncate text-left flex items-center gap-1">
                            <Icon size={compact ? 11 : (large ? 14 : 12)} className="shrink-0 opacity-60" />
                            <span className="truncate">{label}</span>
                        </span>
                        <span className={cn("text-right font-bold text-gray-400 dark:text-gray-500 shrink-0", compact ? "w-[24px]" : (large ? "w-[36px]" : "w-[28px]"))}>
                            -
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
