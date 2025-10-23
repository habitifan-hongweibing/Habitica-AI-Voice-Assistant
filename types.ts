
export interface ApiKeys {
  geminiApiKey: string;
  habiticaUserId: string;
  habiticaApiToken: string;
}

export interface HabiticaTask {
  id: string;
  text: string;
  notes?: string;
  type: 'todo' | 'daily' | 'habit';
  priority?: number; // difficulty
  date?: string; // deadline
  tags?: string[];
  completed?: boolean;
  checklist?: { id: string; text: string; completed: boolean }[];
  up?: boolean;
  down?: boolean;
}

export interface HabiticaTag {
  id: string;
  name: string;
}

export type TaskDifficulty = 'trivial' | 'easy' | 'medium' | 'hard';
export const difficultyMap: { [key in TaskDifficulty]: number } = {
  trivial: 0.1,
  easy: 1,
  medium: 1.5,
  hard: 2,
};
export const reverseDifficultyMap: { [key: number]: TaskDifficulty } = {
  0.1: 'trivial',
  1: 'easy',
  1.5: 'medium',
  2: 'hard',
};

export type HabitDirection = 'positive' | 'negative' | 'both';
export const getHabitDirection = (task: { up?: boolean, down?: boolean }): HabitDirection => {
    if (task.up && task.down) return 'both';
    if (!task.up && task.down) return 'negative';
    // Default to positive if up is true or if both are undefined/false
    return 'positive'; 
}

export interface CreateTaskAction {
  action_type: "create_task";
  task_type: "todo" | "daily" | "habit" | null;
  text: string;
  notes: string | null;
  difficulty: TaskDifficulty | null;
  deadline_date: string | null;
  tags: string[] | null;
  checklist: string[] | null;
  habit_direction?: HabitDirection | null;
}

export interface UpdateTaskAction {
  action_type: "update_task";
  task_search_keywords: string[];
  changes: {
    text?: string | null;
    notes?: string | null;
    difficulty?: TaskDifficulty | null;
    deadline_date?: string | null;
    tags?: string[] | null;
    // FIX: Allow checklist items to have an optional `id` to distinguish between existing and new items.
    checklist?: string[] | { id?: string; text: string; completed: boolean }[] | null;
    add_to_checklist?: string[] | null;
    mark_checklist_items_completed?: string[] | null;
    mark_checklist_items_incomplete?: string[] | null;
    mark_completed?: boolean | null;
    habit_direction?: HabitDirection | null;
  };
}

export interface DeleteTaskAction {
  action_type: "delete_task";
  task_search_keywords: string[];
}

export interface FilterTasksAction {
  action_type: "filter_tasks";
  filter_params: {
    text_contains?: string | null;
    tags_include?: string[] | null;
    tags_all?: string[] | null;
    difficulty?: TaskDifficulty | null;
    due_date_before?: string | null;
    due_date_after?: string | null;
    task_type?: "todo" | "daily" | "habit" | null;
  };
}

export interface AddNewTagAction {
  action_type: "add_new_tag";
  tag_name: string;
}

export interface ErrorAction {
    error: "true";
    message: string;
    action_type?: undefined; // Ensures it doesn't overlap with AiAction
}

export type AiAction = CreateTaskAction | UpdateTaskAction | DeleteTaskAction | FilterTasksAction | AddNewTagAction;
export type Action = AiAction | ErrorAction;


export function isErrorAction(action: any): action is ErrorAction {
    return action && action.error === "true";
}

export function isAiAction(action: any): action is AiAction {
    return action && action.action_type !== undefined;
}