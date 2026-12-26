// Content collections: the shape every video and blog post must have.
// Astro checks each file in src/content/ against this when the site builds,
// and stops with a clear message if something is missing or misspelt.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { sortedLevels as levels } from './lib/levels';

const videos = defineCollection({
  // One Markdown file per video. The file name becomes the video's id and web address.
  loader: glob({ pattern: ['**/*.md', '!**/_*'], base: './src/content/videos' }),

  schema: z
    .object({
      title: z.string(),
      published: z.coerce.date(),           // e.g. 2025-03-14
      durationSeconds: z.number().int().positive().optional(),
      youtubeId: z.string().optional(),     // the part after watch?v= in a YouTube link
      tiktokId: z.string().optional(),      // the number at the end of a TikTok link
      vertical: z.boolean().default(false), // true for portrait videos (shapes the player)
      short: z.boolean().optional(),        // only needed to override the automatic "Short" label
      levels: z.array(z.string()).default([]),  // ids from levels.json, e.g. ["gcse", "a-level"]
      topics: z.array(z.string()).default([]),  // topic ids from those levels, e.g. ["algebra"]
      subtopics: z.array(z.string()).default([]), // subtopic ids from those topics, e.g. ["algebraic-methods"]
      featured: z.boolean().default(false),
      hidden: z.boolean().default(false),   // true = not shown anywhere on the site
    })
    // Extra checks that depend on more than one field.
    .superRefine((video, ctx) => {
      if (!video.youtubeId && !video.tiktokId) {
        ctx.addIssue({ code: 'custom', message: 'Add a youtubeId or a tiktokId (or both).' });
      }
      if (video.topics.length > 0 && video.levels.length === 0) {
        ctx.addIssue({ code: 'custom', message: 'Topics need at least one level too.' });
      }
      for (const levelId of video.levels) {
        if (!levels.some((l) => l.id === levelId)) {
          ctx.addIssue({ code: 'custom', message: 'Unknown level "' + levelId + '". Check levels.json.' });
        }
      }
      // Each topic must belong to at least one of the video's levels.
      const chosenLevels = levels.filter((l) => video.levels.includes(l.id));
      for (const topicId of video.topics) {
        if (!chosenLevels.some((l) => l.topics.some((t) => t.id === topicId))) {
          ctx.addIssue({
            code: 'custom',
            message: 'Topic "' + topicId + '" is not in any of the levels of this video (' + video.levels.join(', ') + '). Check levels.json.',
          });
        }
      }
      // Each subtopic must belong to one of the video's topics (within its levels).
      const chosenTopics = chosenLevels.flatMap((l) => l.topics).filter((t) => video.topics.includes(t.id));
      for (const subtopicId of video.subtopics) {
        if (!chosenTopics.some((t) => t.subtopics?.some((s) => s.id === subtopicId))) {
          ctx.addIssue({
            code: 'custom',
            message: 'Subtopic "' + subtopicId + '" is not in any of the topics of this video (' + video.topics.join(', ') + '). Check levels.json.',
          });
        }
      }
    }),
});

// Blog posts: one folder per post in src/content/blog/, holding index.mdx and its images.
// The folder name becomes the post's web address, e.g. /blog/welcome-to-the-blog
const blog = defineCollection({
  loader: glob({
    pattern: '*/index.mdx',
    base: './src/content/blog',
    generateId: ({ entry }) => entry.replace('/index.mdx', ''),   // "my-post/index.mdx" -> "my-post"
  }),

  // "image" checks that a cover picture exists, and lets Astro shrink it for the web.
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      subtitle: z.string().optional(),
      published: z.coerce.date(),               // e.g. 2027-01-03 (you choose the date shown)
      updated: z.coerce.date().optional(),      // shows "Updated ..." if you edit a post later
      description: z.string().optional(),       // the summary on blog cards and in Google
      cover: image().optional(),                // e.g. ./cover.png, in the post's folder
      coverAlt: z.string().default(''),         // describes the cover for screen readers
      draft: z.boolean().default(false),        // true = only shown in npm run dev, never on the live site
    }),
});

export const collections = { videos, blog };
