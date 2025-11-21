
import React, { useState, useMemo } from 'react';
import type { JournalEntry, JournalEntryStatus } from '../../types';
import { 
    IconPlusCircle, IconSearch, IconFilter, IconDotsVertical, IconEdit, 
    IconTrash, IconEye, IconChevronLeft, IconChevronRight, IconCopy, 
    IconFile, IconCheckCircle, IconXCircle, IconChart, IconPrinter, IconRefresh, IconDownload
} from '../Icons';
import { AreaChart, Area, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const ITEMS_PER_PAGE = 10;

const statusMap: { [key in JournalEntryStatus]: { class: string, text: string, icon: React.ReactNode, bg: string } } = {
    'پیش‌نویس': { class: 'text-gray-600', bg: 'bg-gray-100', text: 'پیش‌نویس', icon: <IconFile className="w-3 h-3"/> },
    'تایید شده': { class: 'text-blue-600', bg: 'bg-blue-100', text: 'تایید شده', icon: <IconCheckCircle className="w-3 h-3"/> },
    'ثبت شده': { class: 'text-emerald-600', bg: 'bg-emerald-100', text: 'ثبت قطعی', icon: <IconCheckCircle className="w-3 h-3"/> },
    'باطل شده': { class: 'text-rose-600', bg: 'bg-rose-100', text: 'باطل شده', icon: <IconXCircle className="w-3 h-3"/> },
};

interface JournalEntriesListPageProps {
    journalEntries: JournalEntry[];
    onNavigate: (page: 'financials-gl-new') => void;
    deleteJournalEntry: (id: string) => void;
    reverseJournalEntry: (id: string) => void;
}

export const JournalEntriesListPage: React.FC<JournalEntriesListPageProps> = ({ journalEntries, onNavigate, deleteJournalEntry, reverseJournalEntry }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<JournalEntryStatus | 'all'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState<'list' | 'card'>('list');

    // --- Analytics Data ---
    const chartData = useMemo(() => {
        // Sort by docNumber to simulate timeline
        const sorted = [...journalEntries].sort((a,b) => a.docNumber - b.docNumber).slice(-20);
        return sorted.map(e => ({
            name: e.docNumber,
            amount: e.totalDebit,
            date: e.date
        }));
    }, [journalEntries]);

    const stats = useMemo(() => ({
        totalDocs: journalEntries.length,
        drafts: journalEntries.filter(e => e.status === 'پیش‌نویس').length,
        volume: journalEntries.reduce((sum, e) => sum + e.totalDebit, 0),
        avgVolume: journalEntries.length > 0 ? journalEntries.reduce((sum, e) => sum + e.totalDebit, 0) / journalEntries.length : 0
    }), [journalEntries]);

    const filteredEntries = useMemo(() => {
        return journalEntries.filter(entry => {
            const matchesSearch = entry.description.toLowerCase().includes(searchTerm.toLowerCase()) || String(entry.docNumber).includes(searchTerm);
            const matchesStatus = statusFilter === 'all' || entry.status === statusFilter;
            return matchesSearch && matchesStatus;
        }).sort((a, b) => b.docNumber - a.docNumber);
    }, [journalEntries, searchTerm, statusFilter]);

    const paginatedEntries = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredEntries.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredEntries, currentPage]);

    const totalPages = Math.ceil(filteredEntries.length / ITEMS_PER_PAGE);

    return (
        <div className="flex flex-col h-full space-y-6 p-2">
            {/* Header Dashboard - Ultra Design */}
            <div className="grid grid-cols-12 gap-6">
                {/* Main Volume Chart */}
                <div className="col-span-12 lg:col-span-8 bg-white dark:bg-[#1E2130] rounded-3xl shadow-soft p-6 border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-4 relative z-10">
                        <div>
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                                <IconChart className="w-5 h-5 text-primary"/>
                                داشبورد عملیات
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">تحلیل حجم ریالی اسناد در گردش</p>
                        </div>
                        <div className="text-right">
                            <p className="text-3xl font-black text-gray-800 dark:text-white font-mono tracking-tight">{(stats.volume/1000000000).toFixed(2)} B <span className="text-sm text-gray-400 font-normal">ریال</span></p>
                            <p className="text-xs text-emerald-500 font-bold mt-1 flex items-center justify-end gap-1">
                                +۱۲٪ رشد ماهانه
                            </p>
                        </div>
                    </div>
                    <div className="h-40 w-full relative z-10">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#7367F0" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#7367F0" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <Tooltip 
                                    contentStyle={{backgroundColor: '#1E2130', border: 'none', borderRadius: '12px', color: '#fff', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)'}}
                                    formatter={(value: number) => value.toLocaleString('fa-IR')}
                                    labelStyle={{color: '#7367F0', fontWeight: 'bold'}}
                                />
                                <Area type="monotone" dataKey="amount" stroke="#7367F0" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" animationDuration={1500}/>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    {/* Decorative */}
                    <div className="absolute -right-10 -top-10 w-64 h-64 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all duration-1000"></div>
                </div>

                {/* Quick Stats & Actions */}
                <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-4 flex-1">
                        <div className="bg-white dark:bg-[#1E2130] rounded-3xl p-5 shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col justify-center items-center text-center hover:scale-105 transition-transform duration-300">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                                <IconFile className="w-6 h-6"/>
                            </div>
                            <p className="text-3xl font-bold text-gray-800 dark:text-white">{stats.totalDocs}</p>
                            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mt-1">کل اسناد</p>
                        </div>
                        <div className="bg-white dark:bg-[#1E2130] rounded-3xl p-5 shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col justify-center items-center text-center hover:scale-105 transition-transform duration-300">
                            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                                <IconEdit className="w-6 h-6"/>
                            </div>
                            <p className="text-3xl font-bold text-gray-800 dark:text-white">{stats.drafts}</p>
                            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mt-1">پیش‌نویس</p>
                        </div>
                    </div>
                    
                    <button 
                        onClick={() => onNavigate('financials-gl-new')}
                        className="w-full py-4 bg-gradient-to-r from-primary to-purple-600 text-white rounded-2xl shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all transform hover:-translate-y-1 flex items-center justify-center gap-3 group"
                    >
                        <div className="p-2 bg-white/20 rounded-xl group-hover:scale-110 transition-transform"><IconPlusCircle className="w-6 h-6"/></div>
                        <div className="text-right">
                            <p className="font-bold text-lg leading-none">سند جدید</p>
                            <p className="text-[10px] opacity-80 mt-1 font-light">ثبت رویداد مالی</p>
                        </div>
                    </button>
                </div>
            </div>

            {/* List Section */}
            <div className="bg-white dark:bg-[#1E2130] rounded-3xl shadow-soft border border-gray-100 dark:border-gray-700 flex flex-col flex-grow overflow-hidden">
                {/* Toolbar */}
                <div className="p-5 border-b border-gray-100 dark:border-gray-700 flex flex-wrap gap-4 items-center justify-between bg-gray-50/30 dark:bg-[#1A1D26]/30 backdrop-blur-sm">
                    <div className="flex items-center gap-3 flex-grow max-w-3xl">
                        <div className="relative flex-grow group">
                            <IconSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors w-5 h-5" />
                            <input 
                                type="text" 
                                placeholder="جستجو در شرح، شماره سند، مبلغ..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                className="w-full pr-12 pl-4 py-3 rounded-2xl bg-white dark:bg-[#151923] border-transparent focus:border-primary/30 shadow-sm focus:shadow-md transition-all text-sm outline-none"
                            />
                        </div>
                        
                        {/* Status Tabs */}
                        <div className="bg-gray-100 dark:bg-[#151923] p-1 rounded-xl flex items-center">
                            <button onClick={() => setStatusFilter('all')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === 'all' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-800 dark:text-white' : 'text-gray-500 hover:text-gray-700'}`}>همه</button>
                            <button onClick={() => setStatusFilter('پیش‌نویس')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === 'پیش‌نویس' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-800 dark:text-white' : 'text-gray-500 hover:text-gray-700'}`}>پیش‌نویس</button>
                            <button onClick={() => setStatusFilter('ثبت شده')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${statusFilter === 'ثبت شده' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-800 dark:text-white' : 'text-gray-500 hover:text-gray-700'}`}>نهایی</button>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl text-gray-500 transition-colors" title="بروزرسانی"><IconRefresh className="w-5 h-5"/></button>
                        <button className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl text-gray-500 transition-colors" title="خروجی اکسل"><IconDownload className="w-5 h-5"/></button>
                        <button className="p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl text-gray-500 transition-colors" title="چاپ لیست"><IconPrinter className="w-5 h-5"/></button>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto flex-grow">
                    <table className="w-full text-sm text-right">
                        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-50/50 dark:bg-[#151923]/50 border-b dark:border-gray-700 sticky top-0 z-10 backdrop-blur-sm">
                            <tr>
                                <th className="px-6 py-4 font-extrabold tracking-wider">شماره</th>
                                <th className="px-6 py-4 font-extrabold tracking-wider">تاریخ</th>
                                <th className="px-6 py-4 font-extrabold tracking-wider">شرح سند</th>
                                <th className="px-6 py-4 font-extrabold tracking-wider text-left">مبلغ (ریال)</th>
                                <th className="px-6 py-4 font-extrabold tracking-wider text-center">وضعیت</th>
                                <th className="px-6 py-4 font-extrabold tracking-wider text-center">عملیات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-[#1E2130]">
                            {paginatedEntries.map((entry) => (
                                <tr key={entry.id} className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-colors duration-200">
                                    <td className="px-6 py-4 font-mono font-bold text-gray-700 dark:text-gray-300 group-hover:text-primary transition-colors">{entry.docNumber}</td>
                                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400 font-mono text-xs">{entry.date}</td>
                                    <td className="px-6 py-4 max-w-md">
                                        <div className="font-bold text-gray-800 dark:text-gray-200 truncate">{entry.description}</div>
                                        <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-2">
                                            <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-gray-500">{entry.lines.length} آرتیکل</span>
                                            <span>•</span>
                                            <span>ماژول: {entry.sourceModule || 'GL'}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-left">
                                        <div className="font-mono font-bold text-gray-800 dark:text-white group-hover:scale-105 transition-transform origin-left inline-block">
                                            {(entry.totalDebit ?? 0).toLocaleString('fa-IR')}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${statusMap[entry.status].bg} ${statusMap[entry.status].class}`}>
                                            {statusMap[entry.status].icon}
                                            {statusMap[entry.status].text}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                       <div className="flex items-center justify-center gap-2 opacity-40 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                                            <button className="p-2 bg-gray-100 hover:bg-blue-50 text-gray-500 hover:text-blue-600 rounded-lg transition-colors shadow-sm" title="مشاهده"><IconEye className="w-4 h-4"/></button>
                                            <button onClick={() => reverseJournalEntry(entry.id)} className="p-2 bg-gray-100 hover:bg-purple-50 text-gray-500 hover:text-purple-600 rounded-lg transition-colors shadow-sm" title="سند معکوس"><IconCopy className="w-4 h-4"/></button>
                                            {entry.status !== 'ثبت شده' && <button onClick={() => deleteJournalEntry(entry.id)} className="p-2 bg-gray-100 hover:bg-rose-50 text-gray-500 hover:text-rose-600 rounded-lg transition-colors shadow-sm" title="حذف"><IconTrash className="w-4 h-4"/></button>}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                <div className="p-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-[#151923]/50">
                    <div className="text-xs text-gray-500">نمایش {((currentPage - 1) * ITEMS_PER_PAGE) + 1} تا {Math.min(currentPage * ITEMS_PER_PAGE, filteredEntries.length)} از {filteredEntries.length} سند</div>
                    <div className="flex gap-2">
                        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg hover:bg-white dark:hover:bg-gray-700 shadow-sm disabled:opacity-50 transition-all"><IconChevronRight className="w-4 h-4"/></button>
                        <div className="flex items-center px-2 gap-1">
                            {[...Array(totalPages)].map((_, i) => (
                                <button 
                                    key={i} 
                                    onClick={() => setCurrentPage(i + 1)}
                                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${currentPage === i + 1 ? 'bg-primary text-white shadow-md scale-110' : 'hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500'}`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                        <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-lg hover:bg-white dark:hover:bg-gray-700 shadow-sm disabled:opacity-50 transition-all"><IconChevronLeft className="w-4 h-4"/></button>
                    </div>
                </div>
            </div>
        </div>
    );
};
