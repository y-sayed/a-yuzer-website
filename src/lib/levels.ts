// The levels, topics and subtopics from levels.json, in one place for the whole site.

import levelsData from '../data/levels.json';

export interface Subtopic {
  id: string;
  name: string;
}

export interface Topic {
  id: string;
  name: string;
  subtopics?: Subtopic[];   // optional: most topics won't have any
}

export interface Level {
  id: string;
  name: string;
  order: number;
  topics: Topic[];
}

// Levels in the order set in levels.json.
export const sortedLevels: Level[] = [...(levelsData as Level[])].sort((a, b) => a.order - b.order);

// Web addresses for each kind of page.
export function levelUrl(level: Level) {
  return '/videos/' + level.id;
}

export function topicUrl(level: Level, topic: Topic) {
  return '/videos/' + level.id + '/' + topic.id;
}

export function subtopicUrl(level: Level, topic: Topic, subtopic: Subtopic) {
  return '/videos/' + level.id + '/' + topic.id + '/' + subtopic.id;
}
