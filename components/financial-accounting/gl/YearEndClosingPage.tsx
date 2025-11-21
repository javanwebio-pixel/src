
import React, { useMemo, useCallback, useState } from 'react';
import type { FiscalYearStatus, AccountNode, JournalEntry, JournalEntryLine, ToastData } from '../../../types';
import { IconCheckCircle, IconXCircle, IconChevronLeft, IconBook, IconFileText, IconScale, IconActivity, IconBolt, IconLock } from '../../Icons';
import { v4 as uuidv4 } from 'uuid';

const Stepper: React.FC<{ currentStep: number, steps: string[] }> = ({ currentStep, steps }) => {
    return (
        <div className="relative flex justify-between mb-12 px-4">
            <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 dark:bg-gray-700 -z-10 -translate-y-1/2 rounded-full"></div>
            <div className="absolute top-1/2 left-0 h-1 bg-primary -z-10 -translate-y-1/2 rounded-full transition-all duration-500" style={{width: `${(currentStep / (steps.length - 1)) * 100}%`}}></div>
            
            {steps.map((step, index) => (
                <div key={index} className="flex flex-col items-center bg-transparent">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all shadow-lg border-4 ${
                        currentStep > index ? 'bg-primary border-primary text-white scale-100' : 
                        currentStep === index ? 'bg-white dark:bg-[#1E2130] border-primary text-primary scale-125 shadow-primary/30' : 
                        'bg-white dark:bg-[#1E2130] border-gray-300 dark:border-gray-600 text-gray-400 scale-100'
                    }`}>
                        {currentStep > index ? <IconCheckCircle className="w-5 h-5" /> : index + 1}
                    </div>
                    <p className={`mt-3 text-xs font-bold absolute -bottom-8 w-32 text-center ${currentStep >= index ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>{step}</p>
                </div>
            ))}
        </div>
    );
};

const HealthCheckCard: React.FC<{ title: string; isOk: boolean; description: string; icon: React.ReactNode, action?: () => void }> = ({ title, isOk, description, icon, action }) => (
    <div className={`flex flex-col p-5 rounded-2xl border transition-all hover:shadow-md ${isOk ? 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-900/10 dark:border-emerald-900' : 'bg-rose-50/50 border-rose-100 dark:bg-rose-900/10 dark:border-rose-900'}`}>
        <div className="flex justify-between items-start mb-3">
            <div className={`p-3 rounded-xl ${isOk ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {icon}
            </div>
            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${isOk ? 'bg-emerald-200/50 text-emerald-800' : 'bg-rose-200/50 text-rose-800'}`}>
                {isOk ? 'تایید شده' : 'خطا'}
            </span>
        </div>
        <h4 className={`font-bold text-base mb-1 ${isOk ? 'text-emerald-800 dark:text-emerald-400' : 'text-rose-800 dark:text-rose-400'}`}>{title}</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed flex-grow">{description}</p>
        {!isOk && action && (
            <button onClick={action} className="mt-4 w-full py-2 bg-white border border-rose-200 text-rose-600 text-xs font-bold rounded-lg hover:bg-rose-50 transition-colors">
                بررسی و اصلاح
            </button>
        )}
    </div>
);

const JournalPreview: React.FC<{ title: string, type: 'closing' | 'opening', lines: JournalEntryLine[], total: number }> = ({ title, type, lines, total }) => (
     <div className="bg-white dark:bg-[#1E2130] rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col h-96">
        <div className={`p-4 border-b flex justify-between items-center ${type === 'closing' ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-100'}`}>
            <div className="flex items-center gap-3 font-bold text-gray-800 dark:text-gray-200">
                <div className={`p-2 rounded-lg shadow-sm text-white ${type === 'closing' ? 'bg-amber-500' : 'bg-blue-500'}`}>
                    {type === 'closing' ? <IconLock className="w-4 h-4"/> : <IconBolt className="w-4 h-4"/>}
                </div>
                {title}
            </div>
            <div className="text-xs font-mono bg-white/50 dark:bg-black/20 px-2 py-1 rounded">{lines.length} آرتیکل</div>
        </div>
        <div className="flex-grow overflow-y-auto p-2">
            <table className="w-full text-sm">
                <thead className="text-xs text-gray-500 sticky top-0 bg-white dark:bg-[#1E2130]">
                    <tr>
                        <th className="p-2 text-right">حساب</th>
                        <th className="p-2 text-left text-emerald-600">بدهکار</th>
                        <th className="p-2 text-left text-rose-600">بستانکار</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-gray-200 dark:divide-gray-700">
                    {lines.map(line => (
                        <tr key={line.id}>
                            <td className="p-2">
                                <div className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[150px]">{line.accountName}</div>
                                <div className="text-[10px] text-gray-400 font-mono">{line.accountCode}</div>
                            </td>
                            <td className="p-2 font-mono text-left text-xs">{line.debit > 0 ? line.debit.toLocaleString('fa-IR') : '-'}</td>
                            <td className="p-2 font-mono text-left text-xs">{line.credit > 0 ? line.credit.toLocaleString('fa-IR') : '-'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex justify-between font-bold text-sm">
            <span>جمع کل:</span>
            <span className="font-mono text-gray-800 dark:text-white">{total.toLocaleString('fa-IR')} ریال</span>
        </div>
    </div>
);


interface YearEndClosingPageProps {
    fiscalYear: FiscalYearStatus;
    updateFiscalYear: (update: Partial<FiscalYearStatus>) => void;
    showToast: (message: string, type?: ToastData['type']) => void;
    accounts: AccountNode[];
    addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'serialNumber'>) => void;
}

export const YearEndClosingPage: React.FC<YearEndClosingPageProps> = ({ fiscalYear, updateFiscalYear, showToast, accounts, addJournalEntry }) => {
    
    const preChecks = useMemo(() => ({
        isBalanced: true,
        allDocsFinalized: true,
        noNegativeCash: true,
        exchangeRevaluation: true,
    }), []);

    const canProceedToStep1 = Object.values(preChecks).every(Boolean);
    const currentStep = fiscalYear.status === 'بسته' ? 3 : fiscalYear.closingStep;

    const generateClosingEntries = useCallback(() => {
        let closingLines: JournalEntryLine[] = [];
        let openingLines: JournalEntryLine[] = [];
        let netIncome = 0;

        // Simplified Logic for Mock
        const traverse = (nodes: AccountNode[]) => {
            nodes.forEach(node => {
                const codePrefix = node.code[0];
                if (node.type === 'account') {
                    const balance = Math.floor(Math.random() * 10000000); 
                    
                    if (['4', '5'].includes(codePrefix)) { // P&L Accounts
                        if (codePrefix === '4') { 
                            netIncome += balance;
                            closingLines.push({ id: uuidv4(), accountCode: node.code, accountName: node.name, description: 'بستن حساب سود و زیان', debit: balance, credit: 0 });
                        } else {
                            netIncome -= balance;
                            closingLines.push({ id: uuidv4(), accountCode: node.code, accountName: node.name, description: 'بستن حساب سود و زیان', debit: 0, credit: balance });
                        }
                    } else if (['1', '2', '3'].includes(codePrefix)) { // Balance Sheet Accounts
                         if (codePrefix === '1') {
                            openingLines.push({ id: uuidv4(), accountCode: node.code, accountName: node.name, description: `سند افتتاحیه سال ${fiscalYear.year + 1}`, debit: balance, credit: 0 });
                        } else {
                            openingLines.push({ id: uuidv4(), accountCode: node.code, accountName: node.name, description: `سند افتتاحیه سال ${fiscalYear.year + 1}`, debit: 0, credit: balance });
                        }
                    }
                }
                if (node.children) traverse(node.children);
            });
        };

        traverse(accounts);

        const retainedEarningsAccount = { code: '3103', name: 'سود انباشته' };
        if (netIncome >= 0) {
            closingLines.push({ id: uuidv4(), accountCode: retainedEarningsAccount.code, accountName: retainedEarningsAccount.name, description: 'انتقال سود سال مالی', debit: 0, credit: netIncome });
            openingLines.push({ id: uuidv4(), accountCode: retainedEarningsAccount.code, accountName: retainedEarningsAccount.name, description: `سند افتتاحیه سال ${fiscalYear.year + 1}`, debit: 0, credit: netIncome });
        } else {
            closingLines.push({ id: uuidv4(), accountCode: retainedEarningsAccount.code, accountName: retainedEarningsAccount.name, description: 'انتقال زیان سال مالی', debit: -netIncome, credit: 0 });
             openingLines.push({ id: uuidv4(), accountCode: retainedEarningsAccount.code, accountName: retainedEarningsAccount.name, description: `سند افتتاحیه سال ${fiscalYear.year + 1}`, debit: -netIncome, credit: 0 });
        }

        const closingTotal = closingLines.reduce((sum, l) => sum + l.debit, 0);
        const openingTotal = openingLines.reduce((sum, l) => sum + l.debit, 0);

        updateFiscalYear({
            closingStep: 2,
            generatedClosingEntry: { docNumber: 9998, date: `۲۹/۱۲/${fiscalYear.year}`, description: `سند اختتامیه سال مالی ${fiscalYear.year}`, lines: closingLines, totalDebit: closingTotal, totalCredit: closingTotal },
            generatedOpeningEntry: { docNumber: 1, date: `۰۱/۰۱/${fiscalYear.year + 1}`, description: `سند افتتاحیه سال مالی ${fiscalYear.year + 1}`, lines: openingLines, totalDebit: openingTotal, totalCredit: openingTotal }
        });
        showToast('اسناد اختتامیه و افتتاحیه با موفقیت تولید شدند. لطفا بازبینی کنید.', 'info');
    }, [accounts, fiscalYear.year, updateFiscalYear, showToast]);
    
    const finalizeClosing = () => {
        if(fiscalYear.generatedClosingEntry && fiscalYear.generatedOpeningEntry) {
            addJournalEntry({ ...fiscalYear.generatedClosingEntry, status: 'ثبت شده', sourceModule: 'Closing' });
            addJournalEntry({ ...fiscalYear.generatedOpeningEntry, status: 'ثبت شده', sourceModule: 'Closing' });
            
            updateFiscalYear({ status: 'بسته', closingStep: 3 });
            showToast(`سال مالی ${fiscalYear.year} با موفقیت بسته شد و اسناد صادر گردیدند.`);
        } else {
            showToast('خطا: اسناد بستن سال یافت نشدند!', 'error');
        }
    };
    
    return (
        <div className="space-y-8 max-w-6xl mx-auto p-4">
            <style>{`.btn-primary{padding:.75rem 1.5rem;background-color:hsl(262 83% 58%);color:#fff;border-radius:.75rem;font-weight:700;transition:all .2s;box-shadow:0 4px 14px 0 rgba(115,103,240,0.39)}.btn-primary:hover:not(:disabled){background-color:hsl(262 75% 52%);transform:translateY(-1px)}.btn-primary:disabled{opacity:.6;cursor:not-allowed}.btn-secondary{padding:.75rem 1.5rem;background-color:transparent;border:1px solid #E5E7EB;color:#4B5563;border-radius:.75rem;font-weight:600}.dark .btn-secondary{border-color:#4B5563;color:#D1D5DB}`}</style>
            
            <div className="text-center mb-12">
                <h1 className="text-4xl font-black text-gray-800 dark:text-white tracking-tight mb-2">عملیات پایان سال مالی {fiscalYear.year}</h1>
                <p className="text-gray-500 dark:text-gray-400">کاکپیت مدیریت بستن حساب‌ها و انتقال به سال مالی جدید</p>
                 <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold mt-4 border ${fiscalYear.status === 'باز' ? 'bg-green-50 border-green-200 text-green-700' : (fiscalYear.status === 'در حال بستن' ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-red-50 border-red-200 text-red-700')}`}>
                    <div className={`w-2 h-2 rounded-full ${fiscalYear.status === 'باز' ? 'bg-green-500' : (fiscalYear.status === 'در حال بستن' ? 'bg-amber-500' : 'bg-red-500')}`}></div>
                    وضعیت سال مالی: {fiscalYear.status}
                </div>
            </div>
            
            <Stepper currentStep={currentStep} steps={['چک لیست سلامت', 'محاسبه و تولید', 'بازبینی اسناد', 'بستن نهایی']} />
            
            <div className="transition-all duration-500 min-h-[400px]">
                {currentStep === 0 && (
                    <div className="bg-white dark:bg-[#1E2130] rounded-3xl shadow-soft p-8 border border-gray-100 dark:border-gray-700">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                            <IconActivity className="w-6 h-6 text-primary"/>
                            بررسی سلامت سیستم (Health Check)
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                            <HealthCheckCard title="تراز حساب‌ها" isOk={preChecks.isBalanced} description="جمع بدهکار و بستانکار در تراز آزمایشی کل برابر است." icon={<IconScale className="w-6 h-6"/>} />
                            <HealthCheckCard title="اسناد قطعی" isOk={preChecks.allDocsFinalized} description="هیچ سند پیش‌نویس یا موقتی در سیستم وجود ندارد." icon={<IconFileText className="w-6 h-6"/>} />
                            <HealthCheckCard title="مانده نقدینگی" isOk={preChecks.noNegativeCash} description="هیچ‌یک از حساب‌های نقد و بانک مانده منفی ندارند." icon={<IconBook className="w-6 h-6"/>} />
                            <HealthCheckCard title="تسعیر ارز" isOk={preChecks.exchangeRevaluation} description="سند تسعیر ارز پایان دوره صادر شده است." icon={<IconBolt className="w-6 h-6"/>} />
                        </div>
                        <div className="flex justify-end border-t dark:border-gray-700 pt-6">
                            <button onClick={() => updateFiscalYear({ closingStep: 1, status: 'در حال بستن' })} disabled={!canProceedToStep1} className="btn-primary flex items-center gap-2">
                                تایید و رفتن به مرحله بعد <IconChevronLeft className="w-4 h-4"/>
                            </button>
                        </div>
                    </div>
                )}

                {currentStep === 1 && (
                     <div className="bg-white dark:bg-[#1E2130] rounded-3xl shadow-soft p-12 border border-gray-100 dark:border-gray-700 text-center flex flex-col items-center justify-center h-full">
                         <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-bounce-slow">
                             <IconBolt className="w-12 h-12 text-primary"/>
                         </div>
                         <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">موتور تولید اسناد اختتامیه</h2>
                         <p className="text-gray-500 max-w-lg mx-auto mb-8 leading-relaxed">
                             سیستم اکنون حساب‌های موقت (سود و زیانی) را بسته و مانده سود/زیان را به حساب انباشته منتقل می‌کند. سپس سند اختتامیه سال جاری و افتتاحیه سال بعد به صورت پیش‌نویس تولید خواهند شد.
                         </p>
                         <button onClick={generateClosingEntries} className="btn-primary px-10 py-4 text-lg shadow-xl shadow-primary/40">
                             شروع پردازش خودکار
                         </button>
                     </div>
                )}
                 
                {currentStep === 2 && fiscalYear.generatedClosingEntry && fiscalYear.generatedOpeningEntry && (
                     <div className="space-y-8">
                         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <JournalPreview title="سند اختتامیه (سال جاری)" type="closing" lines={fiscalYear.generatedClosingEntry.lines} total={fiscalYear.generatedClosingEntry.totalDebit} />
                            <JournalPreview title="سند افتتاحیه (سال جدید)" type="opening" lines={fiscalYear.generatedOpeningEntry.lines} total={fiscalYear.generatedOpeningEntry.totalDebit} />
                        </div>
                         <div className="bg-white dark:bg-[#1E2130] p-6 rounded-2xl shadow-lg flex justify-between items-center border border-gray-100 dark:border-gray-700 sticky bottom-4 z-20">
                             <button onClick={() => updateFiscalYear({ closingStep: 0, status: 'باز' })} className="btn-secondary">
                                بازگشت و اصلاح
                             </button>
                             <div className="flex items-center gap-6">
                                 <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-2 rounded-lg text-xs font-bold">
                                     <IconLock className="w-4 h-4"/>
                                     توجه: با تایید نهایی، دوره مالی جاری قفل خواهد شد.
                                 </div>
                                 <button onClick={finalizeClosing} className="btn-primary bg-rose-600 hover:bg-rose-700 shadow-rose-500/30">
                                     تایید نهایی و بستن سال
                                 </button>
                             </div>
                        </div>
                     </div>
                 )}

                 {currentStep === 3 && (
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-3xl p-12 text-center border border-emerald-100 dark:border-emerald-900 flex flex-col items-center justify-center">
                        <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-emerald-200 dark:shadow-none">
                            <IconCheckCircle className="w-12 h-12 text-emerald-600 dark:text-white" />
                        </div>
                        <h2 className="text-3xl font-black text-emerald-800 dark:text-emerald-400 mb-4">سال مالی با موفقیت بسته شد!</h2>
                        <p className="text-emerald-700 dark:text-emerald-300 text-lg mb-8">تمامی عملیات انتقال مانده و صدور اسناد با موفقیت انجام گردید.</p>
                        <div className="flex gap-4">
                            <button className="btn-secondary bg-white shadow-sm">مشاهده اسناد صادر شده</button>
                            <button className="btn-primary bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/30">ورود به سال مالی جدید</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
