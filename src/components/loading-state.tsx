import { Loader2 } from 'lucide-react'

interface LoadingStateProps {
    label?: string
    sublabel?: string
    variant?: 'fullscreen' | 'card' | 'inline'
}

export function LoadingState({
    label = 'Memuat data...',
    sublabel,
    variant = 'card',
}: LoadingStateProps) {
    if (variant === 'inline') {
        return (
            <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-center">
                <div className="relative flex h-10 w-10 items-center justify-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-blue-500/20" />
                    <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                        <Loader2 className="h-4 w-4 animate-spin" />
                    </span>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            </div>
        )
    }

    const content = (
        <div className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="relative flex h-14 w-14 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-blue-500/15" />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200/80 bg-blue-50 text-blue-600 shadow-sm dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-400">
                    <Loader2 className="h-6 w-6 animate-spin" />
                </span>
            </div>
            <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
                {sublabel && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sublabel}</p>}
            </div>
        </div>
    )

    if (variant === 'fullscreen') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
                {content}
            </div>
        )
    }

    return (
        <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white/80 py-16 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/60">
            {content}
        </div>
    )
}
