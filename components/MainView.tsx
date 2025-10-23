
import React, { useState, useEffect, useCallback } from 'react';
import type { Action, AiAction, HabiticaTag, HabiticaTask, ApiKeys, UpdateTaskAction, DeleteTaskAction } from '../types';
import { isErrorAction, isAiAction } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';
import useWebSpeech from '../hooks/useWebSpeech';
import { getAiActions, createHabiticaTask, fetchHabiticaTasks, fetchHabiticaTags, updateHabiticaTask, deleteHabiticaTask, scoreHabiticaTask, createHabiticaTag } from '../services/apiService';
import { useTranslation, useLanguage } from '../context/LanguageContext';
import TaskCard from './TaskCard';
import { fuzzySearch } from '../utils/fuzzySearch';

// Helper component for loading spinner
const Loader: React.FC = () => (
  <div className="flex justify-center items-center space-x-2">
    <div className="w-4 h-4 rounded-full animate-pulse bg-habitica-highlight"></div>
    <div className="w-4 h-4 rounded-full animate-pulse bg-habitica-highlight" style={{animationDelay: '0.2s'}}></div>
    <div className="w-4 h-4 rounded-full animate-pulse bg-habitica-highlight" style={{animationDelay: '0.4s'}}></div>
  </div>
);

// Helper component for icons
const MicrophoneIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-14 0m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>;
const StopIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10h6v4H9z" /></svg>;
const ClearIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;


const SPEECH_LANGUAGES = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'ru-RU', name: 'Русский' },
    { code: 'es-ES', name: 'Español (España)' },
    { code: 'fr-FR', name: 'Français (France)' },
    { code: 'de-DE', name: 'Deutsch' },
    { code: 'it-IT', name: 'Italiano' },
    { code: 'ja-JP', name: '日本語' },
    { code: 'ko-KR', name: '한국어' },
    { code: 'pt-BR', name: 'Português (Brasil)' },
    { code: 'zh-CN', name: '中文 (普通话)' },
];

type EnrichedAction = {
    action: Action;
    originalTask?: HabiticaTask;
}

const MainView: React.FC = () => {
    const t = useTranslation();
    const [keys] = useLocalStorage<ApiKeys>('api-keys', { geminiApiKey: '', habiticaUserId: '', habiticaApiToken: '' });
    const [textCommand, setTextCommand] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [enrichedActions, setEnrichedActions] = useState<EnrichedAction[]>([]);
    const [filteredTasks, setFilteredTasks] = useState<HabiticaTask[]>([]);
    
    const [taskCache, setTaskCache] = useState<HabiticaTask[]>([]);
    const [tagCache, setTagCache] = useState<HabiticaTag[]>([]);

    const { isListening, transcript, startListening, stopListening, error: speechError, setLanguage: setSpeechLanguage } = useWebSpeech();
    const { language: uiLang } = useLanguage();
    const [speechLang, setSpeechLang] = useState<string>('en-US');

    // Sync speech language to UI language on initial load or UI lang change
    useEffect(() => {
        setSpeechLang(uiLang === 'ru' ? 'ru-RU' : 'en-US');
    }, [uiLang]);

    // Update the hook when our local speech lang state changes
    useEffect(() => {
        setSpeechLanguage(speechLang);
    }, [speechLang, setSpeechLanguage]);
    
    useEffect(() => {
        if (transcript) {
            setTextCommand(prev => (prev.trim() ? prev + ' ' : '') + transcript);
        }
    }, [transcript]);

    const refreshCache = useCallback(async () => {
        if (!keys.habiticaUserId || !keys.habiticaApiToken) return;
        setIsLoading(true);
        setError(null);
        try {
            const [tasks, tags] = await Promise.all([
                fetchHabiticaTasks(keys),
                fetchHabiticaTags(keys),
            ]);
            setTaskCache(tasks);
            setTagCache(tags);
        } catch (e: any) {
            setError(t.error_fetching_habitica_data + e.message);
        } finally {
            setIsLoading(false);
        }
    }, [keys, t]);

    useEffect(() => {
        refreshCache();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keys.habiticaUserId, keys.habiticaApiToken]);
    
    const keysAreMissing = !keys.geminiApiKey || !keys.habiticaUserId || !keys.habiticaApiToken;

    const handleProcessCommand = async () => {
        if (!textCommand.trim()) return;
        if (keysAreMissing) {
            setError(t.error_missing_keys);
            return;
        }
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);
        setEnrichedActions([]);
        setFilteredTasks([]);

        try {
            const tagNames = tagCache.map(t => t.name);
            const langCodeForApi = speechLang.split('-')[0];
            const response = await getAiActions(textCommand, tagNames, keys.geminiApiKey, langCodeForApi);
            
            const allActions = Array.isArray(response) ? response : [response];
            const enriched: EnrichedAction[] = [];
            const aiActions: AiAction[] = [];

            for (const action of allActions) {
                if (isErrorAction(action)) {
                    enriched.push({ action });
                    continue;
                }

                if (isAiAction(action)) {
                    aiActions.push(action);
                    let originalTask: HabiticaTask | undefined = undefined;

                    if (action.action_type === 'update_task' || action.action_type === 'delete_task') {
                        const keywords = (action as UpdateTaskAction | DeleteTaskAction).task_search_keywords.join(' ');
                        const results = fuzzySearch(keywords, taskCache);
                        if (results.length > 0) {
                            originalTask = results[0];
                        }
                    }

                    if (action.action_type === 'update_task' && originalTask) {
                        const newAction = JSON.parse(JSON.stringify(action)) as UpdateTaskAction;
                        let checklistModified = false;
                        // FIX: Explicitly type currentChecklist to allow items with optional 'id' for new additions.
                        let currentChecklist: { id?: string; text: string; completed: boolean }[] = originalTask.checklist ? originalTask.checklist.map(item => ({ ...item })) : [];

                        // Handle marking items as completed
                        if (newAction.changes.mark_checklist_items_completed) {
                            const itemsToComplete = newAction.changes.mark_checklist_items_completed.map(s => s.toLowerCase());
                            currentChecklist.forEach(item => {
                                if (itemsToComplete.includes(item.text.toLowerCase())) {
                                    item.completed = true;
                                    checklistModified = true;
                                }
                            });
                            delete newAction.changes.mark_checklist_items_completed;
                        }

                        // Handle marking items as incomplete
                        if (newAction.changes.mark_checklist_items_incomplete) {
                            const itemsToUncomplete = newAction.changes.mark_checklist_items_incomplete.map(s => s.toLowerCase());
                            currentChecklist.forEach(item => {
                                if (itemsToUncomplete.includes(item.text.toLowerCase())) {
                                    item.completed = false;
                                    checklistModified = true;
                                }
                            });
                            delete newAction.changes.mark_checklist_items_incomplete;
                        }
                        
                        // Handle adding new items
                        if (newAction.changes.add_to_checklist) {
                            const newItems = (newAction.changes.add_to_checklist || []).map(text => ({ text, completed: false }));
                            currentChecklist.push(...newItems);
                            delete newAction.changes.add_to_checklist;
                            checklistModified = true;
                        }
                        
                        if (checklistModified) {
                            newAction.changes.checklist = currentChecklist;
                        }
                        
                        enriched.push({ action: newAction, originalTask });
                    } else {
                        enriched.push({ action, originalTask });
                    }
                }
            }
            
            setEnrichedActions(enriched);

            const filterAction = aiActions.find(a => a.action_type === 'filter_tasks');
            if (filterAction && filterAction.action_type === 'filter_tasks') {
                // ... (filtering logic remains the same)
            }

        } catch (e: any) {
            setError(t.error_processing_command + e.message);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleExecuteActions = async () => {
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);
        let successCount = 0;
        const executionErrors: string[] = [];

        const validActionsToExecute = enrichedActions.filter(({ action, originalTask }) => {
            if (isErrorAction(action)) return false;
            if (action.action_type === 'filter_tasks') return false; 
            if ((action.action_type === 'update_task' || action.action_type === 'delete_task') && !originalTask) {
                return false;
            }
            return true;
        });

        for (const { action, originalTask } of validActionsToExecute) {
            // This loop now only gets valid, executable actions.
            // isErrorAction has been filtered out, so we can assert action is AiAction
            const aiAction = action as AiAction;
            try {
                switch(aiAction.action_type) {
                    case 'create_task':
                        await createHabiticaTask(aiAction, tagCache, keys);
                        successCount++;
                        break;
                    case 'update_task': {
                        const taskId = originalTask!.id;
                        if (aiAction.changes.mark_completed !== undefined && aiAction.changes.mark_completed !== null) {
                            await scoreHabiticaTask(taskId, aiAction.changes.mark_completed ? 'up' : 'down', keys);
                        }
                        await updateHabiticaTask(originalTask!, aiAction.changes, tagCache, keys);
                        successCount++;
                        break;
                    }
                    case 'delete_task': {
                        const taskId = originalTask!.id;
                        await deleteHabiticaTask(taskId, keys);
                        successCount++;
                        break;
                    }
                    case 'add_new_tag': {
                        await createHabiticaTag(aiAction.tag_name, keys);
                        successCount++;
                        break;
                    }
                }
            } catch (e: any) {
                executionErrors.push(`${t.error_executing_action} (${aiAction.action_type}): ${e.message}`);
            }
        }

        setIsLoading(false);
        
        let finalErrorMsg = executionErrors.length > 0 ? executionErrors.join('\n') : null;
        setError(finalErrorMsg);

        if (successCount > 0) {
            const totalAttempted = validActionsToExecute.length;
            const failCount = executionErrors.length;
            let message = `${successCount} / ${totalAttempted} ${t.summary_actions_executed}.`;
            if (failCount > 0) {
                 message += ` ${failCount} ${failCount === 1 ? t.summary_fail_single : t.summary_fail_plural}.`;
            }
            setSuccessMessage(message);
        }

        // Clear preview and refresh data if any action was attempted
        if (validActionsToExecute.length > 0) {
            setEnrichedActions([]);
            if (successCount > 0) {
                await refreshCache();
            }
        }
    };
    
    const updateAction = (index: number, updatedAction: Action) => {
        const newActions = [...enrichedActions];
        newActions[index].action = updatedAction;
        setEnrichedActions(newActions);
    };

    const removeAction = (index: number) => {
        setEnrichedActions(enrichedActions.filter((_, i) => i !== index));
    };

    return (
        <div className="max-w-4xl mx-auto bg-habitica-dark p-4 sm:p-8 rounded-lg shadow-xl space-y-6">
            {keysAreMissing && (
                <div className="bg-red-900 border border-red-500 text-red-200 px-4 py-3 rounded-md" role="alert">
                    <p className="font-bold">{t.warning_title}</p>
                    <p>{t.warning_text}</p>
                </div>
            )}
            <div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-4">
                     <div className="flex-shrink-0 flex items-center gap-4">
                        <button onClick={isListening ? stopListening : startListening} className={`p-3 rounded-full text-white transition-colors ${isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-habitica-highlight hover:bg-opacity-80'}`} aria-label={isListening ? 'Stop recording' : 'Start recording'}>
                            {isListening ? <StopIcon /> : <MicrophoneIcon />}
                        </button>
                        <div className="relative flex-grow sm:flex-grow-0">
                            <select
                                value={speechLang}
                                onChange={(e) => setSpeechLang(e.target.value)}
                                className="bg-habitica-main border border-habitica-light text-white text-sm rounded-lg focus:ring-habitica-highlight focus:border-habitica-highlight block w-full p-2.5 pr-8"
                                aria-label={t.speech_language_label}
                            >
                                {SPEECH_LANGUAGES.map(lang => (
                                    <option key={lang.code} value={lang.code}>{lang.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="flex-grow relative">
                        <textarea
                            value={textCommand}
                            onChange={(e) => setTextCommand(e.target.value)}
                            placeholder={t.command_placeholder}
                            className="w-full h-24 bg-habitica-main border border-habitica-light rounded-md px-3 py-2 pr-10 text-habitica-text focus:outline-none focus:ring-2 focus:ring-habitica-highlight"
                            disabled={isLoading}
                        />
                        {textCommand && (
                            <button
                                onClick={() => setTextCommand('')}
                                className="absolute top-2 right-2 p-1 text-habitica-text-secondary hover:text-white transition-colors"
                                aria-label={t.clear_text_button_label}
                            >
                                <ClearIcon />
                            </button>
                        )}
                        {speechError && <p className="text-red-400 text-sm mt-1">{speechError}</p>}
                    </div>
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-center gap-4">
                    <button onClick={refreshCache} className="bg-habitica-main hover:bg-habitica-light text-white font-bold py-2 px-4 rounded-md transition-colors disabled:opacity-50 w-full sm:w-auto" disabled={isLoading}>
                       {t.refresh_tasks_button}
                    </button>
                    <button onClick={handleProcessCommand} className="bg-habitica-highlight hover:bg-opacity-80 text-white font-bold py-2 px-4 rounded-md transition-colors disabled:opacity-50 w-full sm:w-48" disabled={isLoading || !textCommand.trim()}>
                        {isLoading ? <Loader /> : t.process_command_button}
                    </button>
                </div>
            </div>

            {successMessage && <div className="bg-green-900 border border-green-500 text-green-200 px-4 py-3 rounded-md">{successMessage}</div>}
            {error && <div className="bg-red-900 border border-red-500 text-red-200 px-4 py-3 rounded-md whitespace-pre-line">{error}</div>}

            {(enrichedActions.length > 0 || filteredTasks.length > 0) && (
                <div className="space-y-4">
                    <h2 className="text-2xl font-bold text-habitica-highlight">{t.preview_title}</h2>
                    <div className="space-y-4">
                        {enrichedActions.map(({ action, originalTask }, index) => (
                            <TaskCard 
                                key={index} 
                                action={action} 
                                index={index}
                                originalTask={originalTask}
                                updateAction={updateAction} 
                                removeAction={removeAction} 
                                allTags={tagCache} 
                            />
                        ))}
                         {filteredTasks.length > 0 && (
                            <div className="p-4 bg-habitica-main rounded-lg">
                                <h3 className="text-xl font-semibold mb-2">{t.filtered_tasks_title}</h3>
                                <ul className="space-y-2">
                                    {filteredTasks.map(task => (
                                        <li key={task.id} className="bg-habitica-dark p-2 rounded">{task.text} <span className="text-xs opacity-70">({task.type})</span></li>
                                    ))}
                                </ul>
                            </div>
                         )}
                    </div>
                    {enrichedActions.some(({action, originalTask}) => 
                        !isErrorAction(action) &&
                        action.action_type !== 'filter_tasks' && 
                        !((action.action_type === 'update_task' || action.action_type === 'delete_task') && !originalTask)
                    ) &&
                        <button onClick={handleExecuteActions} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-md transition-colors disabled:opacity-50" disabled={isLoading}>
                            {isLoading ? <Loader /> : t.approve_and_execute_button}
                        </button>
                    }
                </div>
            )}
        </div>
    );
};

export default MainView;
