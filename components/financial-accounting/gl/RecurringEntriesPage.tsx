
import React, { useState } from 'react';
import type { RecurringEntry, AccountNode, ToastData } from '../../../types';
import { IconDeviceFloppy, IconPlusCircle, IconEdit, IconTrash, IconClock, IconCheckCircle, IconCalendar, IconBolt, IconActivity, IconRefresh } from '../../Icons';
import { Modal } from '../../common/Modal';
import { v4 as uuidv4 } from 'uuid';

const RecurringEntryForm: React.FC<{
    onSave: (entry: RecurringEntry) => void,
    onCancel: () => void,
    initialData?: RecurringEntry,
    accounts: AccountNode[],
}> = ({ onSave, onCancel, initialData, accounts }) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || '',
        frequency: initialData?.frequency || 'ماهانه',
        startDate: initialData?.startDate || new Date().toISOString().split('T')[0],
        nextDueDate: initialData?.nextDueDate || new Date().toISOString().split('T')[0],
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            id: initialData?.id || uuidv4(),
            ...formData,
            status: 'فعال',
            lines: initialData?.lines || [] 
        } as RecurringEntry);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div><label className="label-form">عنوان الگو</label><input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input-field w-full" required/></div>
            <div className="grid grid-cols-2 gap-4">
                <div><label className="label-form">دوره تناوب</label><select value={formData.frequency} onChange={e => setFormData({...formData, frequency: e.target.value as any})} className="input-field w-full"><option value="ماهانه">ماهانه</option><option value="سالانه">سالانه</option><option value="هفتگی">هفتگی</option></select></div>
                <div><label className="label-form">تاریخ شروع</label><input type="date" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} className="input-field w-full"/></div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl text-sm text-blue-700 dark:text-blue-300 flex items-start gap-3 border border-blue-100 dark:border-blue-800">
                <IconClock className="w-5 h-5 flex-shrink-0 mt-0.5"/>
                <p>سیستم در سررسید مشخص شده، پیش‌نویس سند را ایجاد کرده و جهت تایید به کارتابل شما ارسال می‌کند.</p>
            </div>
             <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
                <button type="button" onClick={onCancel} className="btn-secondary">لغو</button>
                <button type="submit" className="btn-primary">ذخیره و پیکربندی</button>
            </div>
        </form>
    );
};

interface RecurringEntriesPageProps {
    recurringEntries: RecurringEntry[];
    onRunEntries: () => void;
    setRecurringEntries: React.Dispatch<React.SetStateAction<RecurringEntry[]>>;
    accounts: AccountNode[];
    showToast: (message: string, type?: ToastData['type']) => void;
}

export const RecurringEntriesPage: React.FC<RecurringEntriesPageProps> = ({ recurringEntries, onRunEntries, setRecurringEntries, accounts, showToast }) => {
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<RecurringEntry | null>(null);

    const handleSave = (entry: RecurringEntry) => {
        if(editingEntry) {
            setRecurringEntries(prev => prev.map(e => e.id === entry.id ? entry : e));
            showToast('الگوی خودکار بروزرسانی شد.');
        } else {
            setRecurringEntries(prev => [{...entry, id: uuidv4()}, ...prev]);
            showToast('الگوی جدید ایجاد شد.');
        }
        setModalOpen(false);
        setEditingEntry(null);
    }

    const pendingRuns = recurringEntries.filter(r => r.status === 'فعال' && new Date(r.nextDueDate) <= new Date()).length;
    
    return (
        <div className="space-y-8 p-2">
            <style>{`.label-form{display:block;font-size:.875rem;font-weight:500;color:#374151;margin-bottom:.25rem}.dark .label-form{color:#D1D5DB}.input-field{padding:.5rem .75rem;border-radius:.5rem;background-color:#F9FAFB;border:1px solid #E5E7EB;width:100%}.dark .input-field{background-color:#374151;border-color:#4B5563}.btn-primary{padding:.5rem 1rem;background-color:hsl(262 83% 58%);color:#fff;border-radius:.5rem;font-weight:500;transition:all .2s}.btn-primary:hover{background-color:hsl(262 75% 52%)}.btn-secondary{padding:.5rem 1rem;background-color:#E5E7EB;color:#1F2937;border-radius:.5rem;font-weight:500}.dark .btn-secondary{background-color:#4B5563;color:#F9FAFB}`}</style>
            
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <IconBolt className="w-8 h-8 text-amber-500"/>
                        مرکز اتوماسیون اسناد
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 ml-10">مدیریت رویدادهای مالی تکرار شونده و زمان‌بندی شده</p>
                </div>
            </div>

            {/* Status Board */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Active Monitor */}
                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden group">
                    <div className="relative z-10">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm"><IconActivity className="w-6 h-6"/></div>
                            <span className="px-3 py-1 bg-white/20 rounded-full text-xs font-bold backdrop-blur-sm">فعال</span>
                        </div>
                        <h3 className="text-4xl font-black mt-4">{recurringEntries.filter(r=>r.status==='فعال').length}</h3>
                        <p className="text-emerald-100 text-sm font-medium">الگوی فعال در سیستم</p>
                    </div>
                    <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-700"></div>
                </div>

                {/* Pending Runs */}
                <div className={`rounded-3xl p-6 text-white shadow-lg relative overflow-hidden transition-all ${pendingRuns > 0 ? 'bg-gradient-to-br from-amber-500 to-orange-600' : 'bg-gray-100 dark:bg-gray-800'}`}>
                    <div className="relative z-10">
                        <div className="flex justify-between items-start">
                            <div className={`p-3 rounded-xl backdrop-blur-sm ${pendingRuns > 0 ? 'bg-white/20' : 'bg-white dark:bg-gray-700 text-gray-400'}`}><IconClock className="w-6 h-6"/></div>
                        </div>
                        <h3 className={`text-4xl font-black mt-4 ${pendingRuns > 0 ? 'text-white' : 'text-gray-400'}`}>{pendingRuns}</h3>
                        <p className={`text-sm font-medium ${pendingRuns > 0 ? 'text-amber-100' : 'text-gray-500'}`}>سند در انتظار اجرا</p>
                        
                        {pendingRuns > 0 && (
                            <button onClick={onRunEntries} className="mt-4 w-full py-2 bg-white text-orange-600 rounded-xl font-bold text-sm hover:bg-orange-50 transition-colors shadow-sm flex items-center justify-center gap-2">
                                <IconDeviceFloppy className="w-4 h-4"/> اجرای گروهی
                            </button>
                        )}
                    </div>
                </div>

                {/* Create New */}
                <button onClick={() => { setEditingEntry(null); setModalOpen(true); }} className="rounded-3xl p-6 border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 hover:border-primary hover:text-primary hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all group">
                    <div className="p-4 rounded-full bg-gray-100 dark:bg-gray-800 group-hover:bg-white dark:group-hover:bg-gray-700 mb-3 transition-colors">
                        <IconPlusCircle className="w-8 h-8"/>
                    </div>
                    <span className="font-bold text-lg">تعریف الگوی جدید</span>
                </button>
            </div>

            <div className="bg-white dark:bg-[#1E2130] rounded-3xl shadow-soft p-6 border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <IconRefresh className="w-5 h-5 text-primary"/>
                        برنامه زمان‌بندی
                    </h3>
                </div>
                
                <div className="space-y-4">
                    {recurringEntries.map(entry => (
                        <div key={entry.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-[#151923] rounded-2xl border border-transparent hover:border-primary/30 transition-all group">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md ${
                                    entry.frequency === 'ماهانه' ? 'bg-blue-500' : entry.frequency === 'هفتگی' ? 'bg-purple-500' : 'bg-indigo-500'
                                }`}>
                                    {entry.frequency[0]}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-800 dark:text-white text-lg">{entry.name}</h4>
                                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                        <span className="flex items-center gap-1"><IconCalendar className="w-3 h-3"/> بعدی: <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{entry.nextDueDate}</span></span>
                                        <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                                        <span>آخرین اجرا: {entry.lastRunDate || '---'}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setEditingEntry(entry); setModalOpen(true); }} className="btn-secondary text-xs px-4 py-2">پیکربندی</button>
                                <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"><IconTrash className="w-5 h-5"/></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
             <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={editingEntry ? "پیکربندی الگوی خودکار" : "تعریف اتوماسیون جدید"}>
                <RecurringEntryForm onSave={handleSave} onCancel={() => setModalOpen(false)} initialData={editingEntry!} accounts={accounts} />
            </Modal>
        </div>
    );
};
