
import React from 'react';
import type { Action, AiAction, CreateTaskAction, UpdateTaskAction, DeleteTaskAction, FilterTasksAction, AddNewTagAction, HabiticaTag, TaskDifficulty, HabiticaTask, HabitDirection } from '../types';
import { useTranslation } from '../context/LanguageContext';
import { reverseDifficultyMap, isErrorAction, getHabitDirection } from '../types';


interface TaskCardProps {
    action: Action;
    index: number;
    originalTask?: HabiticaTask;
    updateAction: (index: number, updatedAction: Action) => void;
    removeAction: (index: number) => void;
    allTags: HabiticaTag[];
}

const difficultyOptions: TaskDifficulty[] = ['trivial', 'easy', 'medium', 'hard'];
const taskTypeOptions: Array<'todo' | 'daily' | 'habit'> = ['todo', 'daily', 'habit'];
const habitDirectionOptions: HabitDirection[] = ['positive', 'negative', 'both'];

const TaskCard: React.FC<TaskCardProps> = ({ action, index, originalTask, updateAction, removeAction, allTags }) => {
    const t = useTranslation();
    const handleRemove = () => removeAction(index);

    if (isErrorAction(action)) {
        return (
            <div className="bg-red-900/30 p-4 rounded-lg shadow-md flex items-start space-x-4 border border-red-500/50">
                <div className="flex-grow space-y-2">
                    <h3 className="text-lg font-semibold text-red-400">{t.action_error_title}</h3>
                    <p className="text-red-300">{action.message}</p>
                </div>
                <button onClick={handleRemove} className="text-red-300 hover:text-red-500 transition-colors p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </button>
            </div>
        );
    }

    const renderCardContent = () => {
        const aiAction = action as AiAction;
        switch (aiAction.action_type) {
            case 'create_task': {
                const act = aiAction as CreateTaskAction;
                const handleChange = <K extends keyof CreateTaskAction>(field: K, value: CreateTaskAction[K]) => {
                    updateAction(index, { ...act, [field]: value });
                };

                const handleChecklistItemChange = (itemIndex: number, text: string) => {
                    const newChecklist = [...(act.checklist || [])];
                    newChecklist[itemIndex] = text;
                    handleChange('checklist', newChecklist);
                };

                const handleAddChecklistItem = () => {
                    const newChecklist = [...(act.checklist || []), ''];
                    handleChange('checklist', newChecklist);
                };
                
                const handleRemoveChecklistItem = (itemIndex: number) => {
                    const newChecklist = (act.checklist || []).filter((_, i) => i !== itemIndex);
                    handleChange('checklist', newChecklist);
                };
                
                const handleRemoveTag = (tagToRemove: string) => {
                    const newTags = (act.tags || []).filter(tag => tag !== tagToRemove);
                    handleChange('tags', newTags);
                };

                const handleAddTag = (e: React.ChangeEvent<HTMLSelectElement>) => {
                    const tagToAdd = e.target.value;
                    if (tagToAdd && !(act.tags || []).includes(tagToAdd)) {
                        const newTags = [...(act.tags || []), tagToAdd];
                        handleChange('tags', newTags);
                        e.target.value = "";
                    }
                };


                 return (
                    <>
                        <h3 className="text-lg font-semibold text-habitica-highlight">{t.action_create_task}</h3>
                        <input type="text" value={act.text} onChange={(e) => handleChange('text', e.target.value)} className="w-full bg-habitica-darker p-2 rounded border border-habitica-light" />
                        <textarea value={act.notes || ''} onChange={(e) => handleChange('notes', e.target.value)} placeholder={t.notes_placeholder} className="w-full bg-habitica-darker p-2 rounded border border-habitica-light mt-2" />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
                             <select value={act.task_type || 'todo'} onChange={(e) => handleChange('task_type', e.target.value as 'todo' | 'daily' | 'habit')} className="bg-habitica-darker p-2 rounded border border-habitica-light">
                                {taskTypeOptions.map(opt => <option key={opt} value={opt}>{t[`task_type_${opt}` as keyof typeof t]}</option>)}
                            </select>
                            <select value={act.difficulty || 'easy'} onChange={(e) => handleChange('difficulty', e.target.value as TaskDifficulty)} className="bg-habitica-darker p-2 rounded border border-habitica-light">
                                {difficultyOptions.map(opt => <option key={opt} value={opt}>{t[`difficulty_${opt}` as keyof typeof t]}</option>)}
                            </select>
                            <input type="date" value={act.deadline_date || ''} onChange={(e) => handleChange('deadline_date', e.target.value)} className="bg-habitica-darker p-2 rounded border border-habitica-light" />
                        </div>
                         {act.task_type === 'habit' && (
                            <div className="mt-2">
                                <label className="block text-sm font-medium text-habitica-text-secondary">{t.habit_direction}</label>
                                <select
                                    value={act.habit_direction || 'positive'}
                                    onChange={(e) => handleChange('habit_direction', e.target.value as HabitDirection)}
                                    className="w-full bg-habitica-darker p-2 rounded border border-habitica-light"
                                >
                                    {habitDirectionOptions.map(opt => <option key={opt} value={opt}>{t[`habit_direction_${opt}` as keyof typeof t]}</option>)}
                                </select>
                            </div>
                        )}
                        
                        <div className="mt-3 pt-3 border-t border-habitica-light">
                            <h4 className="text-md font-semibold text-habitica-text-secondary mb-2">{t.tags}</h4>
                            <div className="flex flex-wrap gap-2 items-center">
                                {(act.tags || []).map(tag => (
                                    <div key={tag} className="bg-habitica-darker px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                        <span>{tag}</span>
                                        <button onClick={() => handleRemoveTag(tag)} className="text-red-400 hover:text-red-600 font-bold text-lg leading-none">&times;</button>
                                    </div>
                                ))}
                                <select onChange={handleAddTag} value="" className="bg-habitica-darker p-1 rounded border border-habitica-light text-sm" aria-label={t.add_tag}>
                                    <option value="" disabled>{t.add_tag}</option>
                                    {allTags.filter(tag => !(act.tags || []).map(t => t.toLowerCase()).includes(tag.name.toLowerCase())).map(tag => <option key={tag.id} value={tag.name}>{tag.name}</option>)}
                                </select>
                            </div>
                        </div>

                        {act.task_type !== 'habit' && (
                            <div className="mt-3 pt-3 border-t border-habitica-light">
                                <h4 className="text-md font-semibold text-habitica-text-secondary mb-2">{t.checklist}</h4>
                                <div className="space-y-2">
                                    {(act.checklist || []).map((item, itemIndex) => (
                                        <div key={itemIndex} className="flex items-center space-x-2">
                                            <input type="text" value={item} onChange={(e) => handleChecklistItemChange(itemIndex, e.target.value)} placeholder={t.checklist_item_placeholder} className="flex-grow bg-habitica-darker p-2 rounded border border-habitica-light text-sm" />
                                            <button onClick={() => handleRemoveChecklistItem(itemIndex)} className="text-red-400 hover:text-red-600 p-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button onClick={handleAddChecklistItem} className="mt-2 text-sm text-habitica-highlight hover:underline">+ {t.add_checklist_item}</button>
                            </div>
                        )}
                    </>
                );
            }
            case 'update_task': {
                const act = aiAction as UpdateTaskAction;
                const { changes } = act;

                if (!originalTask) {
                    return <>
                        <h3 className="text-lg font-semibold text-red-400">{t.action_update_task}</h3>
                        <p className="text-red-300">{t.task_not_found_preview} "{act.task_search_keywords.join(', ')}"</p>
                    </>;
                }
                
                const handleFieldChange = <K extends keyof UpdateTaskAction['changes']>(field: K, value: UpdateTaskAction['changes'][K]) => {
                    updateAction(index, { ...act, changes: { ...act.changes, [field]: value } });
                };
                
                const getTagNamesFromIds = (ids: string[] | undefined): string[] => {
                    if (!ids) return [];
                    return allTags.filter(t => ids.includes(t.id)).map(t => t.name);
                };
                const originalTagNames = getTagNamesFromIds(originalTask.tags);
                const currentTags = (changes.tags !== undefined && changes.tags !== null) ? changes.tags : originalTagNames;

                const handleTagsChange = (newTags: string[]) => {
                    handleFieldChange('tags', newTags);
                };

                const handleRemoveTag = (tagToRemove: string) => {
                    handleTagsChange(currentTags.filter(t => t !== tagToRemove));
                };

                const handleAddTag = (e: React.ChangeEvent<HTMLSelectElement>) => {
                    const tagToAdd = e.target.value;
                    if (tagToAdd && !currentTags.includes(tagToAdd)) {
                        handleTagsChange([...currentTags, tagToAdd]);
                    }
                    e.target.value = "";
                };
                
                // FIX: Update function to preserve checklist item IDs and handle the new type.
                const getChecklistForDisplay = (): { id?: string; text: string; completed: boolean }[] => {
                    if (changes.checklist !== undefined && changes.checklist !== null) {
                        if (changes.checklist.length > 0 && typeof changes.checklist[0] === 'string') {
                            return (changes.checklist as string[]).map(text => ({ text, completed: false }));
                        }
                        return changes.checklist as { id?: string; text: string; completed: boolean }[];
                    }
                    return originalTask?.checklist?.map(item => ({ ...item })) || [];
                };
                const currentChecklist = getChecklistForDisplay();

                const handleChecklistChange = (newChecklist: { id?: string; text: string; completed: boolean }[]) => {
                    handleFieldChange('checklist', newChecklist);
                };

                const handleChecklistItemChange = (itemIndex: number, text: string) => {
                    const newChecklist = [...currentChecklist];
                    newChecklist[itemIndex].text = text;
                    handleChecklistChange(newChecklist);
                };

                const handleToggleChecklistItem = (itemIndex: number) => {
                    const newChecklist = [...currentChecklist];
                    newChecklist[itemIndex].completed = !newChecklist[itemIndex].completed;
                    handleChecklistChange(newChecklist);
                };

                const handleAddChecklistItem = () => {
                    handleChecklistChange([...currentChecklist, { text: '', completed: false }]);
                };

                const handleRemoveChecklistItem = (itemIndex: number) => {
                    handleChecklistChange(currentChecklist.filter((_, i) => i !== itemIndex));
                };

                return (
                    <>
                        <h3 className="text-lg font-semibold text-habitica-highlight">{t.action_update_task}</h3>
                        <p className="text-sm text-habitica-text-secondary mb-3">{t.found_task_prompt} "{originalTask.text}"</p>
                        
                        <div className="space-y-3">
                            <div className={`p-2 rounded-md transition-colors ${changes.text !== undefined ? 'bg-habitica-darker border border-habitica-light' : ''}`}>
                                <label className="block text-sm font-medium text-habitica-text-secondary">{t.task_name}</label>
                                {changes.text !== undefined ? 
                                    <input type="text" value={changes.text || ''} onChange={e => handleFieldChange('text', e.target.value)} className="w-full bg-habitica-main p-1 rounded border border-habitica-light"/> :
                                    <p className="text-habitica-text pt-1">{originalTask.text}</p>
                                }
                            </div>
                            <div className="p-2 rounded-md bg-habitica-darker border border-habitica-light">
                                <label className="block text-sm font-medium text-habitica-text-secondary">{t.notes}</label>
                                <textarea
                                    value={changes.notes !== undefined ? (changes.notes || '') : (originalTask.notes || '')}
                                    onChange={e => handleFieldChange('notes', e.target.value)}
                                    className="w-full bg-habitica-main p-1 rounded border border-habitica-light"
                                    placeholder={t.notes_placeholder}
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className={`p-2 rounded-md transition-colors ${changes.difficulty !== undefined ? 'bg-habitica-darker border border-habitica-light' : ''}`}>
                                    <label className="block text-sm font-medium text-habitica-text-secondary">{t.difficulty}</label>
                                    {changes.difficulty !== undefined ?
                                        <select value={changes.difficulty || ''} onChange={e => handleFieldChange('difficulty', e.target.value as TaskDifficulty)} className="w-full bg-habitica-main p-1 rounded border border-habitica-light">
                                            {difficultyOptions.map(opt => <option key={opt} value={opt}>{t[`difficulty_${opt}` as keyof typeof t]}</option>)}
                                        </select> :
                                        <p className="text-habitica-text pt-1">{t[`difficulty_${reverseDifficultyMap[originalTask.priority || 1]}` as keyof typeof t]}</p>
                                    }
                                </div>
                                <div className={`p-2 rounded-md transition-colors ${changes.deadline_date !== undefined ? 'bg-habitica-darker border border-habitica-light' : ''}`}>
                                     <label className="block text-sm font-medium text-habitica-text-secondary">{t.deadline}</label>
                                     {changes.deadline_date !== undefined ?
                                        <input type="date" value={changes.deadline_date || ''} onChange={e => handleFieldChange('deadline_date', e.target.value)} className="w-full bg-habitica-main p-1 rounded border border-habitica-light"/> :
                                        <p className="text-habitica-text pt-1">{originalTask.date?.split('T')[0] || t.no_deadline}</p>
                                     }
                                </div>
                            </div>
                             {originalTask.type === 'habit' && (
                                <div className={`p-2 rounded-md transition-colors ${changes.habit_direction !== undefined ? 'bg-habitica-darker border border-habitica-light' : ''}`}>
                                    <label className="block text-sm font-medium text-habitica-text-secondary">{t.habit_direction}</label>
                                    <select
                                        value={changes.habit_direction !== undefined && changes.habit_direction !== null ? changes.habit_direction : getHabitDirection(originalTask)}
                                        onChange={e => handleFieldChange('habit_direction', e.target.value as HabitDirection)}
                                        className="w-full bg-habitica-main p-1 rounded border border-habitica-light"
                                    >
                                         {habitDirectionOptions.map(opt => <option key={opt} value={opt}>{t[`habit_direction_${opt}` as keyof typeof t]}</option>)}
                                    </select>
                                </div>
                            )}
                        </div>

                        <div className="mt-3 pt-3 border-t border-habitica-light">
                            <h4 className="text-md font-semibold text-habitica-text-secondary mb-2">{t.tags}</h4>
                            <div className="flex flex-wrap gap-2 items-center">
                                {currentTags.map(tag => (
                                    <div key={tag} className="bg-habitica-darker px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                        <span>{tag}</span>
                                        <button onClick={() => handleRemoveTag(tag)} className="text-red-400 hover:text-red-600 font-bold text-lg leading-none">&times;</button>
                                    </div>
                                ))}
                                <select onChange={handleAddTag} value="" className="bg-habitica-darker p-1 rounded border border-habitica-light text-sm" aria-label={t.add_tag}>
                                    <option value="" disabled>{t.add_tag}</option>
                                    {allTags.filter(tag => !currentTags.map(t => t.toLowerCase()).includes(tag.name.toLowerCase())).map(tag => <option key={tag.id} value={tag.name}>{tag.name}</option>)}
                                </select>
                            </div>
                        </div>
                        
                        {originalTask.type !== 'habit' && (
                            <div className="mt-3 pt-3 border-t border-habitica-light">
                                <h4 className="text-md font-semibold text-habitica-text-secondary mb-2">{t.checklist}</h4>
                                <div className="space-y-2">
                                    {currentChecklist.map((item, itemIndex) => (
                                        <div key={item.id || itemIndex} className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                checked={!!item.completed}
                                                onChange={() => handleToggleChecklistItem(itemIndex)}
                                                className="form-checkbox h-5 w-5 bg-habitica-darker border-habitica-light text-habitica-highlight focus:ring-habitica-highlight rounded"
                                            />
                                            <input type="text" value={item.text} onChange={(e) => handleChecklistItemChange(itemIndex, e.target.value)} placeholder={t.checklist_item_placeholder} className="flex-grow bg-habitica-darker p-2 rounded border border-habitica-light text-sm" />
                                            <button onClick={() => handleRemoveChecklistItem(itemIndex)} className="text-red-400 hover:text-red-600 p-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button onClick={handleAddChecklistItem} className="mt-2 text-sm text-habitica-highlight hover:underline">+ {t.add_checklist_item}</button>
                            </div>
                        )}
                    </>
                );
            }
            case 'delete_task': {
                const act = aiAction as DeleteTaskAction;
                if (!originalTask) {
                    return <>
                        <h3 className="text-lg font-semibold text-red-400">{t.action_delete_task}</h3>
                        <p className="text-red-300">{t.task_not_found_preview} "{act.task_search_keywords.join(', ')}"</p>
                    </>;
                }
                 return (
                     <>
                        <h3 className="text-lg font-semibold text-red-400">{t.action_delete_task}</h3>
                        <div className="mt-2 p-3 bg-red-900/30 border border-red-500/50 rounded-lg">
                           <p className="font-bold text-white">{originalTask.text}</p>
                           <p className="text-sm text-habitica-text-secondary italic mt-1">{originalTask.notes || t.no_notes}</p>
                           <div className="flex flex-wrap gap-2 mt-2">
                               {allTags.filter(t => originalTask.tags?.includes(t.id)).map(t => (
                                    <span key={t.id} className="bg-habitica-darker px-2 py-0.5 rounded-full text-xs">{t.name}</span>
                               ))}
                           </div>
                        </div>
                     </>
                 );
            }
            case 'filter_tasks': {
                const act = aiAction as FilterTasksAction;
                return (
                     <>
                        <h3 className="text-lg font-semibold text-blue-400">{t.action_filter_tasks}</h3>
                         <ul className="list-disc list-inside text-sm text-habitica-text-secondary">
                           {Object.entries(act.filter_params).map(([key, value]) => value !== null && <li key={key}>{key}: {JSON.stringify(value)}</li>)}
                        </ul>
                     </>
                 );
            }
            case 'add_new_tag': {
                const act = aiAction as AddNewTagAction;
                 return (
                     <>
                        <h3 className="text-lg font-semibold text-yellow-400">{t.action_add_tag}</h3>
                        <p><span className="font-bold">{t.tag_name}:</span> {act.tag_name}</p>
                     </>
                 );
            }
            default:
                return <p>{t.unknown_action}</p>;
        }
    };
    
    return (
        <div className="bg-habitica-main p-4 rounded-lg shadow-md flex items-start space-x-4">
            <div className="flex-grow space-y-2">
                {renderCardContent()}
            </div>
            <button onClick={handleRemove} className="text-red-300 hover:text-red-500 transition-colors p-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>
        </div>
    );
};

export default TaskCard;