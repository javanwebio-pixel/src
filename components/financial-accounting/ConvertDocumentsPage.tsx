
import React, { useState, useMemo } from 'react';
import type { ConvertibleDocument, JournalEntry, JournalEntryLine, JournalEntryStatus, ToastData } from '../../types';
import { IconChevronRight, IconFilter, IconFileText, IconCheckCircle, IconPlusCircle, IconSwitchHorizontal, IconArrowLeft, IconRefresh, IconBolt } from '../Icons';

const mockConvertibleDocs: ConvertibleDocument[] = [
    { id: 'pf1', docNumber: 1001, date: '۱۴۰۳/۰۵/۱۰', type: 'پیش‌فاکتور', partyName: 'شرکت آلفا', amount: 15000000 },
    { id: 'pf2', docNumber: 1002, date: '۱۴۰۳/۰۵/۱۱', type: 'پیش‌فاکتور', partyName: 'فروشگاه برادران حسینی', amount: 8750000 },
    { id: 'wr1', docNumber: 5001, date: '۱۴۰۳/۰۵/۱۲', type: 'رسید انبار', partyName: 'تامین کننده گاما', amount: 22000000 },
    { id: 'wr2', docNumber: 5002, date: '۱۴۰۳/۰۵/۱۳', type: 'رسید انبار', partyName: 'بازرگانی امید', amount: 12500000 },
    { id: 'pf3', docNumber: 1003, date: '۱۴۰۳/۰۵/۱۳', type: 'پیش‌فاکتور', partyName: 'مشتری ویژه', amount: 4500000 },
];

interface ConvertDocumentsPageProps {
    onNavigate: (page: 'financials-gl-list') => void;
    addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'serialNumber'>) => void;
    showToast: (message: string, type?: ToastData['type']) => void;
    journalEntries: JournalEntry[];
}

export const ConvertDocumentsPage: React.FC<ConvertDocumentsPageProps> = ({ onNavigate, addJournalEntry, showToast, journalEntries }) => {
    const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
    const [convertMode, setConvertMode] = useState<'merge' | 'individual'>('individual');

    const handleSelectDoc = (id: string) => {
        setSelectedDocs(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet;
        });
    };

    const resultingEntriesPreview = useMemo(() => {
        const docs = mockConvertibleDocs.filter(d => selectedDocs.has(d.id));
        if (docs.length === 0) return [];

        if (convertMode === 'individual') {
            return docs.map(doc => {
                const lines: JournalEntryLine[] = [];
                if (doc.type === 'پیش‌فاکتور') {
                    lines.push({ id: `${doc.id}-d`, accountCode: '1103', accountName: 'حساب‌های دریافتنی', description: `بابت پیش فاکتور ${doc.docNumber}`, debit: doc.amount, credit: 0 });
                    lines.push({ id: `${doc.id}-c`, accountCode: '4101', accountName: 'فروش', description: `بابت پیش فاکتور ${doc.docNumber}`, debit: 0, credit: doc.amount });
                } else {
                    lines.push({ id: `${doc.id}-d`, accountCode: '1105', accountName: 'موجودی کالا', description: `بابت رسید انبار ${doc.docNumber}`, debit: doc.amount, credit: 0 });
                    lines.push({ id: `${doc.id}-c`, accountCode: '2101', accountName: 'حساب‌های پرداختنی', description: `بابت رسید انبار ${doc.docNumber}`, debit: 0, credit: doc.amount });
                }
                return { title: `سند ${doc.type} - ${doc.docNumber}`, lines, total: doc.amount };
            });
        } else {
            // Merge Mode
            const lines: JournalEntryLine[] = [];
            let total = 0;
            docs.forEach(doc => {
                total += doc.amount;
                if (doc.type === 'پیش‌فاکتور') {
                    lines.push({ id: `${doc.id}-d`, accountCode: '1103', accountName: 'حساب‌های دریافتنی', description: `بابت پیش فاکتور ${doc.docNumber}`, debit: doc.amount, credit: 0 });
                    lines.push({ id: `${doc.id}-c`, accountCode: '4101', accountName: 'فروش', description: `بابت پیش فاکتور ${doc.docNumber}`, debit: 0, credit: doc.amount });
                } else {
                    lines.push({ id: `${doc.id}-d`, accountCode: '1105', accountName: 'موجودی کالا', description: `بابت رسید انبار ${doc.docNumber}`, debit: doc.amount, credit: 0 });
                    lines.push({ id: `${doc.id}-c`, accountCode: '2101', accountName: 'حساب‌های پرداختنی', description: `بابت رسید انبار ${doc.docNumber}`, debit: 0, credit: doc.amount });
                }
            });
            return [{ title: `سند تجمیعی (${docs.length} مورد)`, lines, total }];
        }
    }, [selectedDocs, convertMode]);
    
    const handleConvertAndSave = () => {
        if (resultingEntriesPreview.length === 0) {
             showToast('لطفا ابتدا حداقل یک سند را انتخاب کنید.', 'error');
             return;
        }
        
        let nextDocNumber = (journalEntries.length > 0 ? Math.max(...journalEntries.map(e => e.docNumber)) : 0) + 1;

        resultingEntriesPreview.forEach(entryPreview => {
            const { debit: totalDebit, credit: totalCredit } = entryPreview.lines.reduce((acc, line) => ({ debit: acc.debit + line.debit, credit: acc.credit + line.credit }), { debit: 0, credit: 0 });
            
            addJournalEntry({
                docNumber: nextDocNumber++,
                date: new Date().toLocaleDateString('fa-IR-u-nu-latn'),
                description: entryPreview.title,
                status: 'ثبت شده' as JournalEntryStatus,
                lines: entryPreview.lines,
                totalDebit,
                totalCredit,
                sourceModule: 'Convert',
            });
        });

        showToast(`${resultingEntriesPreview.length} سند حسابداری با موفقیت صادر شد.`);
        onNavigate('financials-gl-list');
    };

    return (
        <div className="flex flex-col h-full space-y-6 p-2">
            <style>{`.btn-primary{padding:.5rem 1rem;background-color:hsl(262 83% 58%);color:#fff;border-radius:.5rem;font-weight:500;transition:all .2s}.btn-secondary{padding:.5rem 1rem;background-color:#E5E7EB;color:#1F2937;border-radius:.5rem;font-weight:500}.dark .btn-secondary{background-color:#4B5563;color:#F9FAFB}`}</style>
             <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <IconBolt className="w-8 h-8 text-primary"/>
                        تبدیل هوشمند اسناد
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">تبدیل دسته‌ای اسناد عملیاتی به اسناد حسابداری با قابلیت تجمیع.</p>
                </div>
                <div className="flex gap-3">
                    <div className="bg-gray-100 dark:bg-gray-700 p-1 rounded-lg flex items-center">
                        <button onClick={() => setConvertMode('individual')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${convertMode === 'individual' ? 'bg-white dark:bg-[#1E2130] shadow text-primary' : 'text-gray-500'}`}>تکی (Individual)</button>
                        <button onClick={() => setConvertMode('merge')} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${convertMode === 'merge' ? 'bg-white dark:bg-[#1E2130] shadow text-primary' : 'text-gray-500'}`}>تجمیعی (Merge)</button>
                    </div>
                    <button 
                        onClick={handleConvertAndSave}
                        disabled={selectedDocs.size === 0}
                        className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-xl shadow-lg shadow-primary/30 hover:bg-primary-600 transition-all transform hover:-translate-y-0.5 font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <IconSwitchHorizontal className="w-5 h-5" />
                        <span>صدور سند ({selectedDocs.size})</span>
                    </button>
                </div>
            </div>
            
            <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
                {/* Source Side */}
                <div className="lg:col-span-5 bg-white dark:bg-[#1E2130] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-[#151923] flex justify-between items-center">
                        <h2 className="font-bold text-gray-700 dark:text-gray-200">
                            ۱. اسناد قابل تبدیل
                        </h2>
                        <button className="text-gray-400 hover:text-primary"><IconRefresh className="w-4 h-4"/></button>
                    </div>
                    
                    <div className="p-3 border-b border-gray-100 dark:border-gray-700">
                        <input type="text" placeholder="جستجو در اسناد..." className="w-full py-2 px-3 rounded-lg bg-gray-50 dark:bg-gray-800 border-none text-sm focus:ring-2 ring-primary/30"/>
                    </div>

                     <div className="overflow-auto flex-grow p-2 space-y-2">
                        {mockConvertibleDocs.map(doc => (
                            <div key={doc.id} 
                                onClick={() => handleSelectDoc(doc.id)}
                                className={`p-3 rounded-xl border cursor-pointer transition-all flex justify-between items-center group ${
                                    selectedDocs.has(doc.id) 
                                    ? 'bg-primary-50 border-primary dark:bg-primary-900/20 dark:border-primary-800' 
                                    : 'bg-white dark:bg-[#1E2130] border-gray-100 dark:border-gray-700 hover:border-gray-300'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${doc.type === 'پیش‌فاکتور' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{doc.type}</span>
                                        <span className="font-mono text-xs text-gray-500">{doc.docNumber}</span>
                                    </div>
                                    <p className="text-sm font-bold text-gray-800 dark:text-gray-200">{doc.partyName}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-mono font-bold text-primary">{doc.amount.toLocaleString('fa-IR')}</p>
                                    <p className="text-xs text-gray-400">{doc.date}</p>
                                </div>
                                {selectedDocs.has(doc.id) && <div className="absolute right-2 top-2 w-2 h-2 bg-primary rounded-full"></div>}
                            </div>
                        ))}
                     </div>
                </div>

                {/* Center Arrow */}
                <div className="lg:col-span-1 flex items-center justify-center lg:flex-col text-gray-300">
                    <IconArrowLeft className="w-8 h-8 lg:rotate-180 hidden lg:block" />
                    <IconArrowLeft className="w-8 h-8 lg:hidden -rotate-90" />
                </div>

                {/* Target Side */}
                <div className="lg:col-span-6 bg-white dark:bg-[#1E2130] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col relative overflow-hidden">
                    <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-[#151923]">
                        <h2 className="font-bold text-gray-700 dark:text-gray-200">
                            ۲. پیش‌نمایش سند حسابداری ({resultingEntriesPreview.length} سند)
                        </h2>
                    </div>

                    {resultingEntriesPreview.length > 0 ? (
                        <div className="flex-grow overflow-auto p-4 space-y-4 bg-gray-50/30 dark:bg-[#151923]/30">
                            {resultingEntriesPreview.map((preview, idx) => (
                                <div key={idx} className="bg-white dark:bg-[#1E2130] rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                                    <div className="p-3 bg-gray-50 dark:bg-gray-800 border-b dark:border-gray-700 font-bold text-sm flex justify-between">
                                        <span>{preview.title}</span>
                                        <span className="font-mono text-gray-500">جمع: {preview.total.toLocaleString('fa-IR')}</span>
                                    </div>
                                    <table className="w-full text-xs">
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {preview.lines.map(line => (
                                                <tr key={line.id}>
                                                    <td className="p-2 truncate max-w-[120px]" title={line.accountName}>{line.accountName}</td>
                                                    <td className="p-2 truncate max-w-[150px] text-gray-500">{line.description}</td>
                                                    <td className="p-2 font-mono text-emerald-600">{line.debit > 0 ? line.debit.toLocaleString('fa-IR') : ''}</td>
                                                    <td className="p-2 font-mono text-rose-600">{line.credit > 0 ? line.credit.toLocaleString('fa-IR') : ''}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex-grow flex flex-col items-center justify-center text-gray-400">
                            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                                <IconFileText className="w-8 h-8 opacity-50"/>
                            </div>
                            <p className="text-sm">هیچ سندی انتخاب نشده است.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
