
import type { HabiticaTask } from '../types';

// A simple fuzzy search implementation.
// For a more robust solution, a library like Fuse.js would be ideal.
export function fuzzySearch(query: string, tasks: HabiticaTask[]): HabiticaTask[] {
    if (!query) return [];
    
    const queryWords = query.toLowerCase().split(/\s+/).filter(Boolean);

    return tasks
        .map(task => {
            const taskText = task.text.toLowerCase();
            let score = 0;

            // Exact match bonus
            if (taskText.includes(query.toLowerCase())) {
                score += 10;
            }

            // Word-by-word match
            queryWords.forEach(word => {
                if (taskText.includes(word)) {
                    score += 5;
                }
            });

            // Partial match bonus for shorter tasks
            if (score > 0) {
                score += 1 / task.text.length;
            }

            return { ...task, score };
        })
        .filter(task => task.score > 0)
        .sort((a, b) => b.score - a.score);
}
