
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION } from '../constants';
import type { ApiKeys, HabiticaTask, HabiticaTag, Action, CreateTaskAction, UpdateTaskAction } from '../types';
import { difficultyMap } from '../types';

// --- Gemini API Service ---
export const getAiActions = async (command: string, existingTags: string[], apiKey: string, lang: string): Promise<Action[]> => {
    try {
        const ai = new GoogleGenAI({ apiKey });
        
        const currentDate = new Date().toISOString().split('T')[0];
        const fullPrompt = SYSTEM_INSTRUCTION
            .replace('[TAG_PLACEHOLDER]', JSON.stringify(existingTags))
            .replace('[CURRENT_DATE_PLACEHOLDER]', currentDate);

        const userPrompt = `(${lang}) ${command}`;
        
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: userPrompt,
          config: {
              systemInstruction: fullPrompt,
              responseMimeType: "application/json",
          }
        });

        if (!response.text) {
            throw new Error("AI returned an empty response.");
        }
        
        const jsonText = response.text.trim();
        const parsedResponse = JSON.parse(jsonText);
        
        if (Array.isArray(parsedResponse)) {
            return parsedResponse;
        }
        if (typeof parsedResponse === 'object' && parsedResponse !== null) {
            return [parsedResponse];
        }
        
        throw new Error("Invalid JSON structure from AI");
    } catch (error: any) {
        console.error("Error calling Gemini API:", error);
        return [{ error: "true", message: `AI API Error: ${error.message}` }];
    }
};


// --- Habitica API Service ---
const HABITICA_API_BASE = 'https://habitica.com/api/v3';

const getHabiticaHeaders = (keys: ApiKeys) => ({
    'Content-Type': 'application/json',
    'x-api-user': keys.habiticaUserId,
    'x-api-key': keys.habiticaApiToken,
    'x-client': `${keys.habiticaUserId}-HabiticaAIAssistant`
});

async function handleHabiticaResponse(response: Response) {
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Habitica API Error (${response.status}): ${errorData.message || 'Unknown error'}`);
    }
    const data = await response.json();
    return data.data;
}

export const fetchHabiticaTasks = async (keys: ApiKeys): Promise<HabiticaTask[]> => {
    const response = await fetch(`${HABITICA_API_BASE}/tasks/user?types=todos,dailys,habits`, {
        headers: getHabiticaHeaders(keys),
    });
    return handleHabiticaResponse(response);
};

export const fetchHabiticaTags = async (keys: ApiKeys): Promise<HabiticaTag[]> => {
    const response = await fetch(`${HABITICA_API_BASE}/tags`, {
        headers: getHabiticaHeaders(keys),
    });
    return handleHabiticaResponse(response);
};

export const createHabiticaTag = async (tagName: string, keys: ApiKeys): Promise<HabiticaTag> => {
    const body = { name: tagName };
    const response = await fetch(`${HABITICA_API_BASE}/tags`, {
        method: 'POST',
        headers: getHabiticaHeaders(keys),
        body: JSON.stringify(body),
    });
    return handleHabiticaResponse(response);
};

export const createHabiticaTask = async (action: CreateTaskAction, allTags: HabiticaTag[], keys: ApiKeys): Promise<HabiticaTask> => {
    const tagIds = (action.tags || [])
        .map(tagName => allTags.find(t => t.name.toLowerCase() === tagName.toLowerCase())?.id)
        .filter((id): id is string => !!id);

    const body: any = {
        text: action.text,
        type: action.task_type || 'todo',
        notes: action.notes || undefined,
        priority: action.difficulty ? difficultyMap[action.difficulty] : undefined,
        date: action.deadline_date || undefined,
        tags: tagIds.length > 0 ? tagIds : undefined,
        checklist: action.checklist && action.checklist.length > 0
            ? action.checklist.map(itemText => ({ text: itemText, completed: false }))
            : undefined,
    };

    if (body.type === 'habit') {
        switch (action.habit_direction) {
            case 'positive': body.up = true; body.down = false; break;
            case 'negative': body.up = false; body.down = true; break;
            case 'both': body.up = true; body.down = true; break;
            default: body.up = true; body.down = false; // Default to positive
        }
    }

    const response = await fetch(`${HABITICA_API_BASE}/tasks/user`, {
        method: 'POST',
        headers: getHabiticaHeaders(keys),
        body: JSON.stringify(body),
    });
    return handleHabiticaResponse(response);
};

export const updateHabiticaTask = async (task: HabiticaTask, changes: UpdateTaskAction['changes'], allTags: HabiticaTag[], keys: ApiKeys): Promise<HabiticaTask> => {
    const taskId = task.id;
    const body: any = {};
    
    if (changes.text !== undefined && changes.text !== null) body.text = changes.text;
    if (changes.notes !== undefined) body.notes = changes.notes;
    if (changes.difficulty !== undefined && changes.difficulty !== null) body.priority = difficultyMap[changes.difficulty];
    if (changes.deadline_date !== undefined) body.date = changes.deadline_date;

    if (changes.habit_direction !== undefined && changes.habit_direction !== null) {
        switch (changes.habit_direction) {
            case 'positive': body.up = true; body.down = false; break;
            case 'negative': body.up = false; body.down = true; break;
            case 'both': body.up = true; body.down = true; break;
        }
    }

    if (changes.tags !== undefined && changes.tags !== null) {
        const tagIds = changes.tags
            .map(tagName => allTags.find(t => t.name.toLowerCase() === tagName.toLowerCase())?.id)
            .filter((id): id is string => !!id);
        body.tags = tagIds;
    }

    if (changes.checklist !== undefined && changes.checklist !== null) {
        if (changes.checklist.length > 0 && typeof changes.checklist[0] === 'string') {
            body.checklist = (changes.checklist as string[]).map(itemText => ({ text: itemText, completed: false }));
        } else {
            body.checklist = changes.checklist;
        }
    }
    
    if (Object.keys(body).length === 0) {
      return task;
    }
    
    const response = await fetch(`${HABITICA_API_BASE}/tasks/${taskId}`, {
        method: 'PUT',
        headers: getHabiticaHeaders(keys),
        body: JSON.stringify(body),
    });
    return handleHabiticaResponse(response);
};

export const deleteHabiticaTask = async (taskId: string, keys: ApiKeys): Promise<void> => {
    const response = await fetch(`${HABITICA_API_BASE}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: getHabiticaHeaders(keys),
    });
    await handleHabiticaResponse(response);
};

export const scoreHabiticaTask = async (taskId: string, direction: 'up' | 'down', keys: ApiKeys): Promise<void> => {
     const response = await fetch(`${HABITICA_API_BASE}/tasks/${taskId}/score/${direction}`, {
        method: 'POST',
        headers: getHabiticaHeaders(keys),
    });
    await handleHabiticaResponse(response);
}
