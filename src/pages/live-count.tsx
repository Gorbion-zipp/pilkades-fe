import { LoadingState } from '@/components/loading-state'
import { ThemeToggle } from '@/components/theme-toggle'
import api, { getErrorMessage } from '@/lib/api'
import {
    type ElectionItem,
    type ElectionPeriodItem,
    type ElectionRoundItem,
    POSITION_LABELS,
    type PositionType,
    ROUND_STATUS_LABELS,
} from '@/lib/elections'
import { AlertTriangle, ArrowLeft, Award, CheckCircle2, Clock, MapPin, PieChart as PieChartIcon, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

interface ChartRow {
    id: string
    candidate_number: string
    name: string
    vice_name?: string | null
    party_name?: string | null
    votes: number
    percentage?: number
    is_winner?: boolean
    is_elected?: boolean
}

interface Stats {
    total_dpt: number
    total_voted: number
    total_unvoted: number
    percentage: number
}

const PIE_COLORS = [
    '#3b82f6', // blue-500
    '#8b5cf6', // violet-500
    '#06b6d4', // cyan-500
    '#f59e0b', // amber-500
    '#10b981', // emerald-500
    '#ef4444', // red-500
    '#ec4899', // pink-500
    '#f97316', // orange-500
    '#14b8a6', // teal-500
    '#6366f1', // indigo-500
]

// Custom label that shows percentage inside each slice
function renderPieLabel(props: any) {
    const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props
    if (!percent || percent < 0.05) return null // skip tiny slices
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
        <text
            x={x}
            y={y}
            fill="white"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={13}
            fontWeight={700}
        >
            {`${(percent * 100).toFixed(0)}%`}
        </text>
    )
}

// Custom tooltip for pie chart
function PieTooltipContent({ active, payload }: any) {
    if (!active || !payload?.length) return null
    const row = payload[0].payload as ChartRow
    const share = payload[0].payload._share as number

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <p className="font-bold text-slate-900 dark:text-white">
                No. {row.candidate_number} — {row.name}
                {row.vice_name ? ` & ${row.vice_name}` : ''}
            </p>
            {row.party_name && (
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400">{row.party_name}</p>
            )}
            <p className="mt-1 text-slate-600 dark:text-slate-300">
                <span className="font-bold">{row.votes.toLocaleString('id-ID')}</span> suara ({share}%)
            </p>
        </div>
    )
}

// Participation donut tooltip
function ParticipationTooltipContent({ active, payload }: any) {
    if (!active || !payload?.length) return null
    const d = payload[0].payload

    return (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <p className="font-bold text-slate-900 dark:text-white">{d.label}</p>
            <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                <span className="font-bold">{d.value.toLocaleString('id-ID')}</span> pemilih
            </p>
        </div>
    )
}

export default function LiveCountPage() {
    const [periods, setPeriods] = useState<ElectionPeriodItem[]>([])
    const [elections, setElections] = useState<ElectionItem[]>([])
    const [selectedPeriodId, setSelectedPeriodId] = useState('')
    const [selectedPositionFilter, setSelectedPositionFilter] = useState<'' | PositionType>('')
    const [selectedElectionId, setSelectedElectionId] = useState('')
    const [selectedRoundId, setSelectedRoundId] = useState('')
    const [selectedElection, setSelectedElection] = useState<ElectionItem | null>(null)
    const [selectedRound, setSelectedRound] = useState<ElectionRoundItem | null>(null)
    const [evaluation, setEvaluation] = useState<any | null>(null)

    const [stats, setStats] = useState<Stats | null>(null)
    const [chartData, setChartData] = useState<ChartRow[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchLiveCount = useCallback(
        (periodId?: string, electionId?: string, roundId?: string) => {
            const params = new URLSearchParams()
            if (periodId) params.set('period_id', periodId)
            if (electionId) params.set('election_id', electionId)
            if (roundId) params.set('round_id', roundId)

            const qs = params.toString()
            api.get(`/live-count${qs ? `?${qs}` : ''}`)
                .then((response) => {
                    const data = response.data
                    setStats(data.stats)
                    setChartData(data.candidates ?? [])
                    setPeriods(data.periods ?? [])
                    setElections(data.elections ?? [])
                    if (data.selected_period_id && !periodId) {
                        setSelectedPeriodId(data.selected_period_id)
                    }
                    if (data.selected_election) {
                        setSelectedElection(data.selected_election)
                        if (!electionId) setSelectedElectionId(data.selected_election.id)
                    } else {
                        setSelectedElection(null)
                    }
                    if (data.selected_round) {
                        setSelectedRound(data.selected_round)
                        if (!roundId) setSelectedRoundId(data.selected_round.id)
                    } else {
                        setSelectedRound(null)
                    }
                    setEvaluation(data.evaluation ?? null)
                    setError('')
                })
                .catch((err) => setError(getErrorMessage(err, 'Gagal memuat data perolehan suara.')))
                .finally(() => setLoading(false))
        },
        [],
    )

    useEffect(() => {
        fetchLiveCount(selectedPeriodId || undefined, selectedElectionId || undefined, selectedRoundId || undefined)

        const timer = setInterval(() => {
            fetchLiveCount(selectedPeriodId || undefined, selectedElectionId || undefined, selectedRoundId || undefined)
        }, 10000)

        return () => clearInterval(timer)
    }, [fetchLiveCount, selectedPeriodId, selectedElectionId, selectedRoundId])

    const filteredElections = selectedPositionFilter
        ? elections.filter((el) => el.position_type === selectedPositionFilter)
        : elections
    const noElectionForFilter = !loading && periods.length > 0 && filteredElections.length === 0

    const totalVotes = chartData.reduce((sum, row) => sum + row.votes, 0)
    const roundsForElection = selectedElection?.rounds ?? []

    // Pie data with computed share
    const pieData = chartData.map((row) => ({
        ...row,
        _share: totalVotes > 0 ? Math.round((row.votes / totalVotes) * 100) : 0,
    }))

    // Participation donut data
    const participationData = stats
        ? [
              { label: 'Sudah Memilih', value: stats.total_voted, color: '#10b981' },
              { label: 'Belum Memilih', value: stats.total_unvoted, color: '#94a3b8' },
          ]
        : []

    return (
        <div className="flex min-h-screen flex-col justify-between bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
            <header className="mx-auto flex w-full max-w-7xl items-center justify-between border-b border-slate-200 px-6 py-6 dark:border-slate-800">
                <div className="flex items-center gap-3">
                    <Link
                        to="/login"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm transition hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-lg leading-none font-extrabold tracking-tight text-slate-900 dark:text-white">
                            Live Count
                        </h1>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Perolehan suara diperbarui tiap 10 detik
                        </p>
                    </div>
                </div>

                <ThemeToggle />
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-6 py-8">
                {/* Filter Berjenjang: Periode -> Jabatan -> Pemilihan & Lokasi -> Putaran */}
                {periods.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
                        <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Periode Pemilihan
                            </label>
                            <select
                                value={selectedPeriodId}
                                onChange={(e) => {
                                    setLoading(true)
                                    setSelectedPeriodId(e.target.value)
                                    setSelectedPositionFilter('')
                                    setSelectedElectionId('')
                                    setSelectedRoundId('')
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-950"
                            >
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.year} — {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Jabatan
                            </label>
                            <select
                                value={selectedPositionFilter}
                                onChange={(e) => {
                                    const pos = e.target.value as '' | PositionType
                                    setSelectedPositionFilter(pos)
                                    const matching = pos ? elections.filter((el) => el.position_type === pos) : elections
                                    if (matching.length > 0) {
                                        setLoading(true)
                                        setSelectedElectionId(matching[0].id)
                                        setSelectedRoundId('')
                                    } else {
                                        setSelectedElectionId('')
                                        setSelectedRoundId('')
                                    }
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-800 dark:bg-slate-950"
                            >
                                <option value="">Semua Jabatan</option>
                                <option value="bupati">{POSITION_LABELS.bupati}</option>
                                <option value="dprd_kabkota">{POSITION_LABELS.dprd_kabkota}</option>
                                <option value="perbekel">{POSITION_LABELS.perbekel}</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Pemilihan &amp; Lokasi
                            </label>
                            <select
                                value={selectedElectionId}
                                onChange={(e) => {
                                    setLoading(true)
                                    setSelectedElectionId(e.target.value)
                                    setSelectedRoundId('')
                                }}
                                disabled={filteredElections.length === 0}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950"
                            >
                                {filteredElections.length === 0 ? (
                                    <option value="">-- Tidak ada pemilihan --</option>
                                ) : (
                                    filteredElections.map((el) => (
                                        <option key={el.id} value={el.id}>
                                            {el.name} — {el.dapil_name || el.region_name || el.position_label}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Putaran
                            </label>
                            <select
                                value={selectedRoundId}
                                onChange={(e) => {
                                    setLoading(true)
                                    setSelectedRoundId(e.target.value)
                                }}
                                disabled={roundsForElection.length === 0 || noElectionForFilter}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950"
                            >
                                {roundsForElection.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        Putaran {r.round_number} ({ROUND_STATUS_LABELS[r.status]})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                        {error}
                    </div>
                )}

                {loading && (
                    <LoadingState
                        label="Memuat hasil perolehan suara..."
                        sublabel="Menghitung data suara masuk secara real-time"
                    />
                )}

                {!loading && noElectionForFilter && (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                        <MapPin className="mx-auto h-8 w-8 text-slate-400" />
                        <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                            Belum ada acara pemilihan untuk filter ini
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Pilih jabatan lain atau tambahkan acara pemilihan pada periode ini melalui Panel Admin.
                        </p>
                    </div>
                )}

                {!loading && !noElectionForFilter && stats && (
                    <>
                        {/* Stats Cards + Participation Donut */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            {/* Left: Stats cards */}
                            <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                                <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <div className="rounded-2xl bg-blue-500/10 p-3 text-blue-600 dark:text-blue-400">
                                        <Users className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                            Total DPT
                                        </p>
                                        <h3 className="mt-0.5 text-2xl font-black text-slate-900 dark:text-white">
                                            {stats.total_dpt.toLocaleString('id-ID')}
                                        </h3>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                            Sudah Memilih
                                        </p>
                                        <h3 className="mt-0.5 text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                            {stats.total_voted.toLocaleString('id-ID')}
                                        </h3>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">
                                        <Clock className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                            Belum Memilih
                                        </p>
                                        <h3 className="mt-0.5 text-2xl font-black text-amber-600 dark:text-amber-400">
                                            {stats.total_unvoted.toLocaleString('id-ID')}
                                        </h3>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600 dark:text-indigo-400">
                                        <PieChartIcon className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                            Partisipasi
                                        </p>
                                        <h3 className="mt-0.5 text-2xl font-black text-indigo-600 dark:text-indigo-400">
                                            {stats.percentage}%
                                        </h3>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Participation Donut */}
                            <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Tingkat Partisipasi
                                </p>
                                <div className="relative h-44 w-44">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={participationData}
                                                dataKey="value"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={48}
                                                outerRadius={72}
                                                paddingAngle={3}
                                                strokeWidth={0}
                                            >
                                                {participationData.map((d, i) => (
                                                    <Cell key={i} fill={d.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip content={<ParticipationTooltipContent />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    {/* Center label */}
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                        <span className="text-2xl font-black text-slate-900 dark:text-white">
                                            {stats.percentage}%
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-2 flex items-center gap-4 text-[11px]">
                                    <span className="flex items-center gap-1.5">
                                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                        <span className="text-slate-600 dark:text-slate-400">Sudah</span>
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-400" />
                                        <span className="text-slate-600 dark:text-slate-400">Belum</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        {evaluation?.election_mode === 'single_winner' && evaluation?.winner && (
                            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <Award className="h-5 w-5 shrink-0" />
                                <div>
                                    <p className="font-bold">
                                        Unggul / Memenuhi Ambang Batas ({evaluation.threshold_percent}%): No.{' '}
                                        {evaluation.winner.candidate_number} {evaluation.winner.name}
                                    </p>
                                    <p>
                                        {evaluation.winner.votes} suara ({evaluation.winner.percentage}%)
                                    </p>
                                </div>
                            </div>
                        )}

                        {evaluation?.election_mode === 'single_winner' && evaluation?.needs_runoff && (
                            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                                <AlertTriangle className="h-5 w-5 shrink-0" />
                                <div>
                                    <p className="font-bold">
                                        Belum Memenuhi Ambang Batas ({evaluation.threshold_percent}%) — Lanjut Putaran Berikutnya
                                    </p>
                                    <p>
                                        Belum ada paslon yang mencapai minimal {evaluation.threshold_percent}% suara pada putaran ini.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Pie Chart + Legend Card */}
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                        {selectedElection
                                            ? `${selectedElection.name} — Putaran ${selectedRound?.round_number ?? 1}`
                                            : 'Perolehan Suara per Paslon'}
                                    </h2>
                                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                        Total {totalVotes.toLocaleString('id-ID')} suara masuk
                                    </p>
                                </div>

                                {selectedElection && (
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                            {selectedElection.position_label}
                                        </span>
                                        {(selectedElection.dapil_name || selectedElection.region_name) && (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                                <MapPin className="h-3 w-3" />
                                                {selectedElection.dapil_name || selectedElection.region_name}
                                            </span>
                                        )}
                                        {selectedRound && (
                                            <span
                                                className={`rounded-lg px-2.5 py-1 ${
                                                    selectedRound.status === 'active'
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                                }`}
                                            >
                                                {ROUND_STATUS_LABELS[selectedRound.status]}
                                            </span>
                                        )}
                                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {selectedElection.election_mode === 'multi_seat'
                                                ? `${selectedElection.seat_count} Kursi`
                                                : `Ambang Menang ${selectedElection.win_threshold_percent ?? 50}%`}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {chartData.length === 0 ? (
                                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Belum ada data paslon.</p>
                                </div>
                            ) : (
                                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
                                    {/* Pie Chart */}
                                    <div className="flex items-center justify-center">
                                        <div className="h-72 w-72 sm:h-80 sm:w-80">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={pieData}
                                                        dataKey="votes"
                                                        cx="50%"
                                                        cy="50%"
                                                        outerRadius="85%"
                                                        innerRadius="30%"
                                                        paddingAngle={2}
                                                        strokeWidth={2}
                                                        stroke="#ffffff"
                                                        label={renderPieLabel}
                                                        labelLine={false}
                                                        animationBegin={0}
                                                        animationDuration={800}
                                                        animationEasing="ease-out"
                                                    >
                                                        {pieData.map((row, index) => (
                                                            <Cell
                                                                key={row.id}
                                                                fill={PIE_COLORS[index % PIE_COLORS.length]}
                                                                className="drop-shadow-sm transition-opacity hover:opacity-80"
                                                            />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip content={<PieTooltipContent />} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                    {/* Legend / detail list */}
                                    <div className="flex flex-col justify-center space-y-3">
                                        {pieData.map((row, index) => {
                                            const color = PIE_COLORS[index % PIE_COLORS.length]

                                            return (
                                                <div
                                                    key={row.id}
                                                    className="group flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 transition hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700"
                                                >
                                                    {/* Color dot */}
                                                    <span
                                                        className="inline-block h-4 w-4 shrink-0 rounded-lg"
                                                        style={{ backgroundColor: color }}
                                                    />

                                                    {/* Info */}
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                                No. {row.candidate_number}
                                                            </span>
                                                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                                                {row.name}
                                                                {row.vice_name ? ` & ${row.vice_name}` : ''}
                                                            </p>
                                                        </div>
                                                        {row.party_name && (
                                                            <p className="mt-0.5 text-[11px] text-indigo-600 dark:text-indigo-400">
                                                                {row.party_name}
                                                                {row.is_elected ? ' • Kursi Terpilih' : ''}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Votes */}
                                                    <div className="shrink-0 text-right">
                                                        <span className="text-lg font-black text-slate-900 dark:text-white">
                                                            {row.votes.toLocaleString('id-ID')}
                                                        </span>
                                                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                            {row._share}% suara
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {evaluation?.election_mode === 'multi_seat' &&
                            Array.isArray(evaluation.party_results) &&
                            evaluation.party_results.length > 0 && (
                                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                        Alokasi Kursi Partai DPRD (Sainte-Laguë — {evaluation.seat_count} Kursi)
                                    </h3>
                                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                                        {(evaluation.party_results as Array<any>).map((p: any) => (
                                            <div
                                                key={p.party_name}
                                                className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-950"
                                            >
                                                <div className="flex items-center justify-between font-bold">
                                                    <span>{p.party_name}</span>
                                                    <span className="text-blue-600 dark:text-blue-400">
                                                        {p.seats_won} Kursi ({p.total_votes} suara)
                                                    </span>
                                                </div>
                                                {p.elected_candidates.length > 0 && (
                                                    <p className="mt-1.5 text-[11px] text-slate-500">
                                                        Caleg Terpilih:{' '}
                                                        {p.elected_candidates
                                                            .map((ec: any) => `${ec.name} (${ec.votes})`)
                                                            .join(', ')}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                    </>
                )}
            </main>

            <footer className="mx-auto w-full max-w-7xl px-6 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                &copy; {new Date().getFullYear()} Panitia Pemilihan Digital Wilayah Bali (E-Voting).
            </footer>
        </div>
    )
}
