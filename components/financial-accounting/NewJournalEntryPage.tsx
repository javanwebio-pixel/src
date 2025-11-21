
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import type { JournalEntry, JournalEntryLine, ToastData, AccountNode, JournalEntryTemplate, TafsiliGroup, TafsiliAccount } from '../../types';
import { 
    IconPlusCircle, IconTrash, IconChevronRight, IconDeviceFloppy, IconScale, IconSettings, 
    IconTable, IconCalendar, IconFile, IconMenu, IconBrain, IconCheckCircle, IconXCircle, 
    IconSearch, IconCopy, IconWallet, IconBolt, IconPaperclip, IconHistory, IconShare, IconArrowLeft, IconUser
} from '../Icons';
import { Modal } from '../common/Modal';
import { v4 as uuidv4 } from 'uuid';

// --- Helpers ---
const flattenAccounts = (nodes: AccountNode[]): { code: string; name: string }[] => {
    let flatList: { code: string; name: string }[] = [];
    nodes.forEach(node => {
        if (node.type === 'account') flatList.push({ code: node.code, name: node.name });
        if (node.children) flatList = flatList.concat(flattenAccounts(node.children));
    });
    return flatList;
};

const initialLine: Omit<JournalEntryLine, 'id'> = {
    accountCode: '', accountName: '', description: '', debit: 0, credit: 0, tafsiliId: '', tafsiliName: '', costCenterId: '', projectId: '', currency: 'IRR'
};

// --- AI Sentinel Component (Ultra Feature) ---
const AISentinel: React.FC<{ lines: JournalEntryLine[], difference: number, isBalanced: boolean }> = ({ lines, difference, isBalanced }) => {
    const analysis = useMemo(() => {
        const alerts = [];
        
        // 1. Balance Check
        if (!isBalanced) alerts.push({ type: 'error', text: 'سند تراز نیست. اختلاف را بررسی کنید.', confidence: 100 });
        
        // 2. Liquidity Risk Analysis
        const cashAccounts = ['1101', '1102']; // Mock codes
        const totalCashOut = lines.filter(l => cashAccounts.some(c => l.accountCode.startsWith(c))).reduce((sum, l) => sum + Number(l.credit), 0);
        if (totalCashOut > 500000000) alerts.push({ type: 'warning', text: 'هشدار: خروج نقدینگی سنگین (بیش از ۵۰۰ میلیون ریال). نیاز به تایید مدیر مالی.', confidence: 90 });

        // 3. Pattern Recognition (Mock)
        const suspiciousLines = lines.filter(l => l.accountCode.startsWith('5') && l.credit > 0); // Expense credit? usually debit
        if (suspiciousLines.length > 0) alerts.push({ type: 'info', text: 'نکته: بستانکار شدن حساب هزینه معمول نیست (مگر در اصلاحات).', confidence: 75 });

        // 4. Completeness
        const emptyDesc = lines.filter(l => l.accountCode && !l.description);
        if (emptyDesc.length > 0) alerts.push({ type: 'warning', text: `${emptyDesc.length} آرتیکل بدون شرح تفصیلی هستند.`, confidence: 100 });

        return alerts;
    }, [lines, difference, isBalanced]);

    if (lines.every(l => !l.accountCode)) return (
        <div className="p-4 bg-white/5 rounded-xl text-center text-gray-400 text-xs border border-white/10 border-dashed">
            <IconBrain className="w-8 h-8 mx-auto mb-2 opacity-50"/>
            <p>دستیار هوشمند منتظر ورود اطلاعات است...</p>
        </div>
    );

    if (analysis.length === 0) return (
        <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20 flex items-start gap-3 animate-pulse-slow">
            <div className="p-2 bg-emerald-500 text-white rounded-lg"><IconCheckCircle className="w-5 h-5"/></div>
            <div>
                <h4 className="font-bold text-emerald-500 text-sm">وضعیت سلامت: عالی</h4>
                <p className="text-xs text-emerald-600/80 mt-1">هیچ ریسک یا خطای محاسباتی یافت نشد.</p>
            </div>
        </div>
    );

    return (
        <div className="space-y-3">
            {analysis.map((alert, idx) => (
                <div key={idx} className={`p-3 rounded-xl border flex items-start gap-3 ${
                    alert.type === 'error' ? 'bg-rose-500/10 border-rose-500/20 text-rose-600' : 
                    alert.type === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-600' : 
                    'bg-blue-500/10 border-blue-500/20 text-blue-600'
                }`}>
                    <div className={`mt-0.5 ${
                        alert.type === 'error' ? 'text-rose-500' : alert.type === 'warning' ? 'text-amber-500' : 'text-blue-500'
                    }`}>
                        {alert.type === 'error' ? <IconXCircle className="w-5 h-5"/> : <IconBolt className="w-5 h-5"/>}
                    </div>
                    <div>
                        <p className="text-xs font-bold">{alert.text}</p>
                        <p className="text-[10px] opacity-70 mt-1">دقت تحلیل: {alert.confidence}%</p>
                    </div>
                </div>
            ))}
        </div>
    );
};

// --- Main Page ---
interface NewJournalEntryPageProps {
    onNavigate: (page: 'financials-gl-list') => void;
    addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'serialNumber'>) => void;
    nextSerialNumber: number;
    showToast: (message: string, type?: ToastData['type']) => void;
    accounts: AccountNode[];
    templates: JournalEntryTemplate[];
    tafsiliGroups: TafsiliGroup[];
    tafsiliAccounts: TafsiliAccount[];
    saveButtonRef: React.RefObject<HTMLButtonElement>;
}

export const NewJournalEntryPage: React.FC<NewJournalEntryPageProps> = ({ onNavigate, addJournalEntry, nextSerialNumber, showToast, accounts, templates, tafsiliGroups, tafsiliAccounts, saveButtonRef }) => {
    const [docNumber, setDocNumber] = useState(nextSerialNumber.toString());
    const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
    const [description, setDescription] = useState('');
    const [referenceNo, setReferenceNo] = useState('');
    const [entryState, setEntryState] = useState<'Draft' | 'Checked' | 'Approved' | 'Posted'>('Draft');
    const [lines, setLines] = useState<JournalEntryLine[]>([
        { id: uuidv4(), ...initialLine },
        { id: uuidv4(), ...initialLine },
        { id: uuidv4(), ...initialLine },
        { id: uuidv4(), ...initialLine },
        { id: uuidv4(), ...initialLine },
    ]);

    const flatAccounts = useMemo(() => flattenAccounts(accounts), [accounts]);

    const { totalDebit, totalCredit, difference } = useMemo(() => {
        const totals = lines.reduce((acc, line) => {
            acc.debit += Number(line.debit) || 0;
            acc.credit += Number(line.credit) || 0;
            return acc;
        }, { debit: 0, credit: 0 });
        return { totalDebit: totals.debit, totalCredit: totals.credit, difference: totals.debit - totals.credit };
    }, [lines]);

    const isBalanced = Math.abs(difference) < 1;

    // --- Keyboard Navigation & Shortcuts ---
    useEffect(() => {
        const handleGlobalKeys = (e: KeyboardEvent) => {
            if (e.key === 'F2') handleSave();
            if (e.key === 'Insert') addLine();
        };
        window.addEventListener('keydown', handleGlobalKeys);
        return () => window.removeEventListener('keydown', handleGlobalKeys);
    }, [lines, docNumber, date, description, isBalanced]);

    const handleLineChange = useCallback((id: string, field: keyof JournalEntryLine, value: any) => {
        setLines(prevLines => prevLines.map(line => {
            if (line.id !== id) return line;
            const updates: Partial<JournalEntryLine> = { [field]: value };
            
            if (field === 'accountCode') {
                const acc = flatAccounts.find(a => a.code === value || a.name === value); 
                if (acc) {
                    updates.accountCode = acc.code;
                    updates.accountName = acc.name;
                }
            }
            if (field === 'tafsiliId') {
                 const taf = tafsiliAccounts.find(t => t.id === value);
                 if(taf) updates.tafsiliName = taf.name;
            }
            if (field === 'description' && value === '*') {
                const idx = prevLines.findIndex(l => l.id === id);
                if (idx > 0) updates.description = prevLines[idx - 1].description;
                else updates.description = description; 
            }
            if (field === 'debit' && Number(value) > 0) updates.credit = 0;
            if (field === 'credit' && Number(value) > 0) updates.debit = 0;

            return { ...line, ...updates };
        }));
    }, [flatAccounts, tafsiliAccounts, description]);

    const addLine = useCallback(() => {
        setLines(prev => [...prev, { ...initialLine, id: uuidv4(), description: description || prev[prev.length-1]?.description || '' }]);
    }, [description]);

    const removeLine = (id: string) => {
        if (lines.length <= 1) return;
        setLines(prev => prev.filter(l => l.id !== id));
    };

    const handleSave = () => {
        if (!isBalanced) { showToast('سند تراز نیست.', 'error'); return; }
        const validLines = lines.filter(l => l.accountCode && (l.debit > 0 || l.credit > 0));
        if(validLines.length === 0) { showToast('سند خالی است.', 'error'); return; }

        addJournalEntry({
            docNumber: Number(docNumber),
            date: new Date(date).toLocaleDateString('fa-IR-u-nu-latn'),
            description: description || 'سند صادره',
            status: 'ثبت شده',
            lines: validLines,
            totalDebit,
            totalCredit,
            sourceModule: 'GL',
            referenceNumber: referenceNo
        });
        showToast('سند با موفقیت ثبت شد.');
        onNavigate('financials-gl-list');
    };

    const autoBalance = () => {
        if (difference !== 0) {
            const newLineId = uuidv4();
            setLines(prev => [...prev, { ...initialLine, id: newLineId, [difference > 0 ? 'credit' : 'debit']: Math.abs(difference), description: 'تراز خودکار سیستم' }]);
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#F8F9FA] dark:bg-[#0F111A] overflow-hidden">
            {/* Top Navigation Bar */}
            <div className="h-16 bg-white dark:bg-[#1E2130] border-b dark:border-gray-700 flex items-center justify-between px-6 shadow-sm z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => onNavigate('financials-gl-list')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500 transition-all">
                        <IconArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-gray-800 dark:text-white">سند حسابداری جدید</h1>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                            سیستم آماده ثبت
                        </p>
                    </div>
                </div>

                {/* Workflow Steps */}
                <div className="hidden md:flex items-center bg-gray-100 dark:bg-[#151923] rounded-lg p-1">
                    {['Draft', 'Checked', 'Approved', 'Posted'].map((step, i) => (
                        <div key={step} className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                            entryState === step ? 'bg-white dark:bg-[#1E2130] text-primary shadow-sm' : 'text-gray-400'
                        }`}>
                            {i + 1}. {step === 'Draft' ? 'پیش‌نویس' : step === 'Checked' ? 'بررسی شده' : step === 'Approved' ? 'تایید شده' : 'ثبت قطعی'}
                        </div>
                    ))}
                </div>

                <div className="flex items-center gap-3">
                    <button className="btn-icon" title="پیوست‌ها"><IconPaperclip className="w-5 h-5"/></button>
                    <button className="btn-icon" title="تاریخچه"><IconHistory className="w-5 h-5"/></button>
                    <div className="h-6 w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>
                    <button onClick={handleSave} ref={saveButtonRef} className="btn-primary shadow-lg shadow-primary/30 flex items-center gap-2 px-6 py-2.5">
                        <IconDeviceFloppy className="w-5 h-5"/>
                        <span>ثبت سند (F2)</span>
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Main Form Area */}
                <div className="flex-1 flex flex-col h-full relative">
                    {/* Metadata Form */}
                    <div className="p-6 grid grid-cols-12 gap-6 bg-white/50 dark:bg-[#1E2130]/50 backdrop-blur-md border-b dark:border-gray-700 transition-all">
                        <div className="col-span-2 relative group">
                            <label className="label-float">شماره سند</label>
                            <input type="text" value={docNumber} onChange={e => setDocNumber(e.target.value)} className="input-ultra font-mono text-center font-bold text-lg text-primary" />
                        </div>
                        <div className="col-span-2 relative group">
                            <label className="label-float">تاریخ سند</label>
                            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input-ultra font-mono text-center" />
                        </div>
                        <div className="col-span-2 relative group">
                            <label className="label-float">عطف / فرعی</label>
                            <input type="text" value={referenceNo} onChange={e => setReferenceNo(e.target.value)} className="input-ultra font-mono text-center" />
                        </div>
                        <div className="col-span-6 relative group">
                            <label className="label-float">شرح کلی سند</label>
                            <input type="text" value={description} onChange={e => setDescription(e.target.value)} className="input-ultra" placeholder="توضیحات اصلی سند..." />
                        </div>
                    </div>

                    {/* Ultra Grid */}
                    <div className="flex-1 overflow-auto bg-white dark:bg-[#151923] relative">
                        <table className="w-full border-collapse">
                            <thead className="bg-[#F3F4F6] dark:bg-[#1A1D26] sticky top-0 z-10 text-xs text-gray-500 font-bold uppercase tracking-wider border-b dark:border-gray-700">
                                <tr>
                                    <th className="w-10 p-3 text-center">#</th>
                                    <th className="w-32 p-3 text-right">کد حساب</th>
                                    <th className="min-w-[200px] p-3 text-right">نام حساب (معین)</th>
                                    <th className="w-48 p-3 text-right">تفصیلی شناور</th>
                                    <th className="min-w-[250px] p-3 text-right">شرح آرتیکل</th>
                                    <th className="w-40 p-3 text-left text-emerald-600">بدهکار</th>
                                    <th className="w-40 p-3 text-left text-rose-600">بستانکار</th>
                                    <th className="w-10 p-3"></th>
                                </tr>
                            </thead>
                            <tbody className="text-sm divide-y divide-gray-100 dark:divide-gray-800">
                                {lines.map((line, idx) => (
                                    <tr key={line.id} className="group hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-colors relative">
                                        <td className="text-center text-gray-400 font-mono text-xs">{idx + 1}</td>
                                        
                                        <td className="p-0">
                                            <input 
                                                value={line.accountCode}
                                                onChange={e => handleLineChange(line.id, 'accountCode', e.target.value)}
                                                className="input-grid font-mono text-blue-600 font-bold"
                                                placeholder="کد..."
                                                list={`accs-${line.id}`}
                                            />
                                            <datalist id={`accs-${line.id}`}>{flatAccounts.map(a => <option key={a.code} value={a.code}>{a.name}</option>)}</datalist>
                                        </td>

                                        <td className="p-3 text-gray-600 dark:text-gray-300 font-medium truncate max-w-[200px]">
                                            {line.accountName || <span className="text-gray-300 italic">انتخاب کنید...</span>}
                                        </td>

                                        <td className="p-0">
                                            <select 
                                                value={line.tafsiliId}
                                                onChange={e => handleLineChange(line.id, 'tafsiliId', e.target.value)}
                                                className="input-grid text-xs"
                                            >
                                                <option value=""></option>
                                                {tafsiliAccounts.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                            </select>
                                        </td>

                                        <td className="p-0">
                                            <input 
                                                value={line.description}
                                                onChange={e => handleLineChange(line.id, 'description', e.target.value)}
                                                className="input-grid"
                                                placeholder="شرح..."
                                            />
                                        </td>

                                        <td className="p-0 relative">
                                            <input 
                                                type="number"
                                                value={line.debit || ''}
                                                onChange={e => handleLineChange(line.id, 'debit', e.target.value)}
                                                className={`input-grid font-mono text-left font-bold ${line.debit > 0 ? 'bg-emerald-50/30 text-emerald-600' : ''}`}
                                            />
                                        </td>

                                        <td className="p-0 relative">
                                            <input 
                                                type="number"
                                                value={line.credit || ''}
                                                onChange={e => handleLineChange(line.id, 'credit', e.target.value)}
                                                className={`input-grid font-mono text-left font-bold ${line.credit > 0 ? 'bg-rose-50/30 text-rose-600' : ''}`}
                                            />
                                        </td>

                                        <td className="text-center">
                                            <button onClick={() => removeLine(line.id)} className="text-gray-300 hover:text-rose-500 p-1 transition-colors opacity-0 group-hover:opacity-100"><IconTrash className="w-4 h-4"/></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div onClick={addLine} className="p-3 text-xs text-gray-400 hover:text-primary hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors border-b border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center gap-2 font-medium">
                            <IconPlusCircle className="w-4 h-4"/> سطر جدید (Insert)
                        </div>
                    </div>

                    {/* Footer Status Bar */}
                    <div className="bg-white dark:bg-[#1E2130] border-t dark:border-gray-700 p-4 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)] z-30 flex items-center justify-between">
                        <div className="flex items-center gap-8 text-sm">
                            <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">جمع بدهکار</span>
                                <span className="text-xl font-mono font-bold text-emerald-600">{totalDebit.toLocaleString('fa-IR')}</span>
                            </div>
                            <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                            <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">جمع بستانکار</span>
                                <span className="text-xl font-mono font-bold text-rose-600">{totalCredit.toLocaleString('fa-IR')}</span>
                            </div>
                            <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                            <div className="flex flex-col">
                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">اختلاف تراز</span>
                                <span className={`text-xl font-mono font-bold ${isBalanced ? 'text-gray-400' : 'text-red-600 animate-pulse'}`}>{Math.abs(difference).toLocaleString('fa-IR')}</span>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                            {!isBalanced && (
                                <button onClick={autoBalance} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors border border-rose-100">
                                    <IconScale className="w-4 h-4"/> تراز خودکار
                                </button>
                            )}
                            {isBalanced && (
                                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                                    <IconCheckCircle className="w-4 h-4"/> سند تراز است
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* AI & Tools Sidebar */}
                <div className="w-80 bg-white border-r dark:bg-[#151923] dark:border-gray-700 flex flex-col shadow-xl z-30">
                    <div className="p-5 border-b dark:border-gray-700">
                        <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <IconBrain className="w-5 h-5 text-primary animate-pulse-slow"/>
                            دستیار هوشمند (AI Sentinel)
                        </h3>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-5 space-y-6">
                        {/* AI Analysis */}
                        <AISentinel lines={lines} difference={difference} isBalanced={isBalanced} />

                        {/* Shortcuts Legend */}
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
                            <h4 className="font-bold text-xs text-gray-500 mb-3 uppercase tracking-wider">کلیدهای میانبر</h4>
                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>ذخیره سند</span><kbd className="kbd">F2</kbd></div>
                                <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>سطر جدید</span><kbd className="kbd">Insert</kbd></div>
                                <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>کپی سطر</span><kbd className="kbd">Ctrl+D</kbd></div>
                                <div className="flex justify-between text-gray-600 dark:text-gray-400"><span>کپی شرح</span><kbd className="kbd">*</kbd></div>
                            </div>
                        </div>

                        {/* Templates Quick Access */}
                        <div>
                            <h4 className="font-bold text-xs text-gray-500 mb-3 uppercase tracking-wider flex justify-between items-center">
                                الگوهای پیشنهادی
                                <button className="text-primary text-[10px] hover:underline">بیشتر</button>
                            </h4>
                            <div className="space-y-2">
                                {templates.slice(0, 3).map(t => (
                                    <button key={t.id} className="w-full text-right p-3 rounded-lg border hover:border-primary/50 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all group">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-xs text-gray-700 dark:text-gray-300 group-hover:text-primary">{t.name}</span>
                                            <IconCopy className="w-3 h-3 text-gray-400 group-hover:text-primary"/>
                                        </div>
                                        <p className="text-[10px] text-gray-400 mt-1 truncate">{t.description}</p>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .label-float { font-size: 0.7rem; font-weight: 700; color: #9CA3AF; text-transform: uppercase; display: block; margin-bottom: 0.25rem; }
                .input-ultra { width: 100%; background: transparent; border: none; border-bottom: 2px solid #E5E7EB; padding: 0.5rem 0; transition: all 0.2s; color: inherit; }
                .dark .input-ultra { border-bottom-color: #374151; }
                .input-ultra:focus { outline: none; border-bottom-color: #7367F0; }
                .input-grid { width: 100%; height: 100%; background: transparent; border: none; outline: none; padding: 0.75rem; transition: background 0.2s; color: inherit; }
                .input-grid:focus { background: rgba(115, 103, 240, 0.05); box-shadow: inset 0 0 0 2px #7367F0; }
                .kbd { background: #E5E7EB; padding: 0.1rem 0.4rem; border-radius: 0.25rem; font-family: monospace; font-weight: bold; font-size: 0.7rem; color: #4B5563; }
                .dark .kbd { background: #374151; color: #9CA3AF; }
                .btn-icon { padding: 0.5rem; border-radius: 0.75rem; color: #6B7280; transition: all 0.2s; }
                .btn-icon:hover { background: #F3F4F6; color: #7367F0; }
                .dark .btn-icon:hover { background: #374151; }
            `}</style>
        </div>
    );
};
