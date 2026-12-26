// Imports every video from the YouTube channel into src/content/videos/,
// one Markdown file per video.
//
// Run it with:   npm run import:youtube
// Preview only:  npm run import:youtube -- --dry-run   (lists videos, writes nothing)
//
// Safe to run again later: videos that already have a file are skipped,
// so the level and topic tags are never overwritten.

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const CHANNEL_HANDLE = '@imayuzer';
const VIDEOS_DIR = 'src/content/videos';
const API = 'https://www.googleapis.com/youtube/v3';

const apiKey = process.env.YOUTUBE_API_KEY;
const dryRun = process.argv.includes('--dry-run');

if (!apiKey) {
  console.error('No YOUTUBE_API_KEY found. Add it to the .env file in the project folder.');
  process.exit(1);
}

// Ask the YouTube API for something and return the JSON answer.
async function youtube(endpoint, params) {
  const url = new URL(API + '/' + endpoint);
  for (const [name, value] of Object.entries({ ...params, key: apiKey })) {
    url.searchParams.set(name, value);
  }
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    // Show YouTube's explanation, but never the address (it contains the key).
    throw new Error('YouTube API error (' + response.status + '): ' + (data.error?.message ?? 'unknown'));
  }
  return data;
}

// "PT1M5S" (YouTube's duration format) -> 65 seconds
function toSeconds(isoDuration) {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return undefined;
  const [, hours = 0, minutes = 0, seconds = 0] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

// "Why does -1 × -1 = 1?!" -> "why-does-1-1-1"
function toFileName(title) {
  return (
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/, '') || 'video'
  );
}

// Find which YouTube videos already have a file, so we don't create duplicates.
async function existingYoutubeIds() {
  await mkdir(VIDEOS_DIR, { recursive: true });
  const ids = new Set();
  for (const name of await readdir(VIDEOS_DIR)) {
    if (!name.endsWith('.md')) continue;
    const text = await readFile(path.join(VIDEOS_DIR, name), 'utf8');
    const match = text.match(/^youtubeId:\s*["']?([\w-]+)/m);
    if (match) ids.add(match[1]);
  }
  return ids;
}

// 1. Find the channel's "uploads" playlist (every channel has one listing all its videos).
const channel = await youtube('channels', { part: 'contentDetails', forHandle: CHANNEL_HANDLE });
const uploadsPlaylist = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
if (!uploadsPlaylist) throw new Error('Could not find the channel ' + CHANNEL_HANDLE + '.');

// 2. Collect every video id from that playlist, 50 at a time (YouTube's maximum per request).
const videoIds = [];
let pageToken;
do {
  const page = await youtube('playlistItems', {
    part: 'contentDetails',
    playlistId: uploadsPlaylist,
    maxResults: 50,
    ...(pageToken && { pageToken }),
  });
  videoIds.push(...page.items.map((item) => item.contentDetails.videoId));
  pageToken = page.nextPageToken;
} while (pageToken);

// 3. Get each video's details (title, date, description, length), again 50 at a time.
const videos = [];
for (let i = 0; i < videoIds.length; i += 50) {
  const batch = await youtube('videos', {
    part: 'snippet,contentDetails,status,player',
    maxHeight: 360, // asks YouTube for the player's shape, so we can tell portrait Shorts from landscape videos
    id: videoIds.slice(i, i + 50).join(','),
  });
  videos.push(...batch.items.filter((v) => v.status.privacyStatus === 'public'));
}

// 4. Write a file for each new video.
const alreadyImported = await existingYoutubeIds();
const usedNames = new Set((await readdir(VIDEOS_DIR)).map((name) => name.replace(/\.md$/, '')));
let created = 0;

for (const video of videos) {
  if (alreadyImported.has(video.id)) continue;

  let name = toFileName(video.snippet.title);
  for (let n = 2; usedNames.has(name); n++) name = toFileName(video.snippet.title) + '-' + n;
  usedNames.add(name);

  // The new file, one line per entry. join('\n') puts a line break between each.
  const file = [
    '---',
    'title: ' + JSON.stringify(video.snippet.title),
    'published: ' + video.snippet.publishedAt.slice(0, 10),
    'durationSeconds: ' + (toSeconds(video.contentDetails.duration) ?? 1),
    'youtubeId: ' + JSON.stringify(video.id),
    'vertical: ' + (Number(video.player.embedHeight) > Number(video.player.embedWidth)),
    'levels: []',
    'topics: []',
    'featured: false',
    '---',
    '',
    video.snippet.description.trim(),
    '',
  ].join('\n');

  if (dryRun) {
    console.log('would create ' + name + '.md   (' + video.snippet.title + ')');
  } else {
    await writeFile(path.join(VIDEOS_DIR, name + '.md'), file);
  }
  created++;
}

console.log(
  '\n' + videos.length + ' public videos on ' + CHANNEL_HANDLE + '. ' +
    (dryRun ? 'Would create' : 'Created') + ' ' + created + ' new file(s), ' +
    'skipped ' + (videos.length - created) + ' already imported.'
);
