
import React, { useState, useCallback } from 'react';
import type { JournalEntryTemplate, JournalEntryLine, AccountNode } from '../../../types';
import { IconPlusCircle, IconEdit, IconTrash, IconFileText, IconCopy, IconBook, IconSearch } from '../../Icons';
import { Modal } from '../../common/Modal';
import { v4 as uuidv4 } from 'uuid';

const TemplateForm: React.FC<{
    onSave: (template: Omit<JournalEntryTemplate, 'id'> | JournalEntryTemplate) => void;
    onCancel: () => void;
    initialData?: JournalEntryTemplate | null;
    accounts: AccountNode[];
}> = ({ onSave, onCancel, initialData, accounts }) => {
    const isEditing = !!initialData;
    const [name, setName] = useState(initialData?.name || '');
    const [description, setDescription] = useState(initialData?.description || '');
    const [lines, setLines] = useState<Omit<JournalEntryLine, 'id'>[]>(initialData?.lines || [{ accountCode: '', accountName: '', description: '', debit: 0, credit: 0 }]);

    const handleLineChange = useCallback((index: number, field: keyof Omit<JournalEntryLine, 'id'>, value: any) => {
        setLines(prev => prev.map((line, i) => i === index ? { ...line, [field]: value } : line));
    }, []);

    const addLine = useCallback(() => setLines(prev => [...prev, { accountCode: '', accountName: '', description: '', debit: 0, credit: 0 }]), []);
    const removeLine = useCallback((index: number) => setLines(prev => prev.filter((_, i) => i !== index)), []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const templateData = {
            name,
            description,
            lines: lines.filter(l => l.accountCode && (l.debit > 0 || l.credit > 0)),
        };

        if (isEditing && initialData) {
            onSave({ ...initialData, ...templateData });
        } else {
            onSave(templateData);
        }
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="label-form">نام الگو</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="input-field w-full" placeholder="مثال: پرداخت حقوق ماهانه"/>
            </div>
            <div>
                <label className="label-form">توضیحات</label>
                <input type="text" value={description} onChange={e => setDescription(e.target.value)} className="input-field w-full" placeholder="توضیح کاربرد این الگو"/>
            </div>
             <div className="overflow-hidden border rounded-xl dark:border-gray-600 mt-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-2 border-b dark:border-gray-600 flex justify-between items-center">
                    <h4 className="font-bold text-xs uppercase text-gray-500">ساختار سند</h4>
                    <button type="button" onClick={addLine} className="text-xs text-primary font-bold hover:underline">+ افزودن سطر</button>
                </div>
                <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 sticky top-0">
                            <tr><th className="p-2 font-medium text-right">کد حساب</th><th className="p-2 font-medium text-right w-1/3">شرح پیش‌فرض</th><th className="p-2 font-medium w-20 text-center">بدهکار</th><th className="p-2 font-medium w-20 text-center">بستانکار</th><th className="w-8"></th></tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-700">
                            {lines.map((line, index) => (
                                <tr key={index} className="group hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td className="p-1"><input type="text" value={line.accountCode} onChange={e => handleLineChange(index, 'accountCode', e.target.value)} className="input-grid font-mono text-xs"/></td>
                                    <td className="p-1"><input type="text" value={line.description} onChange={e => handleLineChange(index, 'description', e.target.value)} className="input-grid text-xs"/></td>
                                    <td className="p-1"><input type="number" value={line.debit || ''} onChange={e => handleLineChange(index, 'debit', Number(e.target.value))} className="input-grid font-mono text-center text-xs"/></td>
                                    <td className="p-1"><input type="number" value={line.credit || ''} onChange={e => handleLineChange(index, 'credit', Number(e.target.value))} className="input-grid font-mono text-center text-xs"/></td>
                                    <td className="p-1 text-center"><button type="button" onClick={() => removeLine(index)} className="text-gray-300 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100"><IconTrash className="w-3 h-3"/></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={onCancel} className="btn-secondary">لغو</button>
                <button type="submit" className="btn-primary">ذخیره الگو</button>
            </div>
        </form>
    )
}

interface JournalEntryTemplatesPageProps {
    templates: JournalEntryTemplate[];
    addTemplate: (template: Omit<JournalEntryTemplate, 'id'>) => void;
    updateTemplate: (template: JournalEntryTemplate) => void;
    deleteTemplate: (id: string) => void;
    accounts: AccountNode[];
}

export const JournalEntryTemplatesPage: React.FC<JournalEntryTemplatesPageProps> = ({ templates, addTemplate, updateTemplate, deleteTemplate, accounts }) => {
    const [isModalOpen, setModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState<JournalEntryTemplate | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredTemplates = templates.filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const handleSave = (templateData: Omit<JournalEntryTemplate, 'id'> | JournalEntryTemplate) => {
        if ('id' in templateData) {
            updateTemplate(templateData);
        } else {
            addTemplate(templateData);
        }
        setModalOpen(false);
        setEditingTemplate(null);
    };

    const handleEdit = (template: JournalEntryTemplate) => {
        setEditingTemplate(template);
        setModalOpen(true);
    };

    return (
        <div className="space-y-6 h-full flex flex-col">
            <style>{`.label-form{display:block;font-size:.875rem;font-weight:500;color:#374151;margin-bottom:.25rem}.dark .label-form{color:#D1D5DB}.input-field{padding:.5rem .75rem;border-radius:.5rem;background-color:#F9FAFB;border:1px solid #E5E7EB;width:100%}.dark .input-field{background-color:#374151;border-color:#4B5563}.input-field:focus{outline:2px solid transparent;outline-offset:2px;--tw-ring-color:hsl(262 83% 58%);box-shadow:0 0 0 2px var(--tw-ring-color)}.input-grid{width:100%;background:transparent;border:none;outline:none;padding:0.5rem;}.input-grid:focus{background:rgba(115,103,240,0.1);box-shadow:inset 0 0 0 2px #7367F0;}.btn-primary{padding:.5rem 1rem;background-color:hsl(262 83% 58%);color:#fff;border-radius:.5rem;font-weight:500;transition:all .2s}.btn-primary:hover{background-color:hsl(262 75% 52%)}.btn-secondary{padding:.5rem 1rem;background-color:#E5E7EB;color:#1F2937;border-radius:.5rem;font-weight:500;transition:background-color .2s}.dark .btn-secondary{background-color:#4B5563;color:#F9FAFB}.btn-secondary:hover{background-color:#D1D5DB}.dark .btn-secondary:hover{background-color:#6B7280}`}</style>
            
            <div className="flex justify-between items-center flex-shrink-0">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white">کتابخانه الگوهای سند</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">الگوهای آماده برای سرعت بخشیدن به ثبت اسناد تکراری.</p>
                </div>
                <div className="flex gap-3">
                    <div className="relative">
                        <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4"/>
                        <input type="text" placeholder="جستجوی الگو..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-4 pr-10 py-2 rounded-xl bg-white dark:bg-[#1E2130] border border-gray-200 dark:border-gray-700 text-sm w-64 shadow-sm"/>
                    </div>
                    <button onClick={() => { setEditingTemplate(null); setModalOpen(true); }} className="btn-primary flex items-center gap-2 shadow-lg shadow-primary/20"><IconPlusCircle className="w-5 h-5"/> الگوی جدید</button>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-y-auto pb-4">
                {filteredTemplates.map(t => (
                    <div key={t.id} className="group bg-white dark:bg-[#1E2130] rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-5 hover:shadow-lg hover:border-primary/30 hover:-translate-y-1 transition-all duration-300 flex flex-col h-48 cursor-pointer">
                        <div className="flex justify-between items-start mb-3">
                            <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-300 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                                <IconBook className="w-6 h-6"/>
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={(e) => { e.stopPropagation(); handleEdit(t); }} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"><IconEdit className="w-4 h-4"/></button>
                                <button onClick={(e) => { e.stopPropagation(); deleteTemplate(t.id); }} className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"><IconTrash className="w-4 h-4"/></button>
                            </div>
                        </div>
                        
                        <h3 className="font-bold text-gray-800 dark:text-white text-lg mb-1 truncate">{t.name}</h3>
                        <p className="text-xs text-gray-500 line-clamp-2 mb-auto">{t.description || 'بدون توضیحات'}</p>
                        
                        <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between mt-2">
                            <span className="text-[10px] font-bold text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md">{t.lines.length} آرتیکل</span>
                            <button className="text-xs font-bold text-primary flex items-center gap-1 hover:underline group-hover:translate-x-[-4px] transition-transform">
                                استفاده <IconCopy className="w-3 h-3"/>
                            </button>
                        </div>
                    </div>
                ))}
                
                {/* Add New Card Placeholder */}
                <button onClick={() => { setEditingTemplate(null); setModalOpen(true); }} className="rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center p-6 text-gray-400 hover:text-primary hover:border-primary hover:bg-primary-50/50 transition-all h-48">
                    <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <IconPlusCircle className="w-6 h-6 opacity-50"/>
                    </div>
                    <span className="font-bold text-sm">ساخت الگوی جدید</span>
                </button>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={editingTemplate ? "ویرایش الگو" : "ایجاد الگوی جدید"}>
                <TemplateForm onSave={handleSave} onCancel={() => setModalOpen(false)} initialData={editingTemplate} accounts={accounts} />
            </Modal>
        </div>
    );
};
