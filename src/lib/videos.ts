// Helpers for working with videos, shared by every page that shows them.

import { getCollection, type CollectionEntry } from 'astro:content';
import { sortedLevels, levelUrl } from './levels';

export type Video = CollectionEntry<'videos'>;

// Pages that already import sortedLevels from here keep working.
export { sortedLevels };

// Every video, newest first.
export async function getVideos() {
  const videos = await getCollection('videos', (video) => !video.data.hidden);
  return videos.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

// The web address of a video's own page.
export function videoUrl(video: Video) {
  return '/video/' + video.id;
}

// YouTube's thumbnail image for a video (480 × 360).
export function thumbnailUrl(video: Video) {
  return video.data.youtubeId ? 'https://i.ytimg.com/vi/' + video.data.youtubeId + '/hqdefault.jpg' : undefined;
}

// Is this a YouTube Short: Portrait, and within YouTube's 3-minute short limit?
// A video file can override this with  short: true  or  short: false.
export function isShort(video: Video) {
  if (video.data.short !== undefined) return video.data.short;
  const { vertical, durationSeconds = 0, published } = video.data;
  const limit = published >= new Date('2024-10-15') ? 180 : 60;
  return vertical && durationSeconds <= limit;
}

// Format time durations for the videos on the display pages
// 65 -> "1:05",  3725 -> "1:02:05"
export function formatDuration(totalSeconds?: number) {
  if (!totalSeconds) return '';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0 ? hours + ':' + String(minutes).padStart(2, '0') + ':' + seconds : minutes + ':' + seconds;
}

// The labels shown on a video's page: just its levels, each linking to that level's page.
export function videoTags(video: Video) {
  return sortedLevels
    .filter((level) => video.data.levels.includes(level.id))
    .map((level) => ({ label: level.name, href: levelUrl(level) }));
}

// Everything the search box can find a video by: its title, plus the names of
// its levels, topics and subtopics (and "Short" for Shorts). Descriptions are left out on purpose.
export function searchText(video: Video) {
  const names = [video.data.title];
  if (isShort(video)) names.push('Short');

  for (const level of sortedLevels) {
    if (video.data.levels.includes(level.id)) names.push(level.name);

    for (const topic of level.topics) {
      if (video.data.topics.includes(topic.id)) names.push(topic.name);

      for (const subtopic of topic.subtopics ?? []) {
        if (video.data.subtopics.includes(subtopic.id)) names.push(subtopic.name);
      }
    }
  }

  return names.join(' ');
}
