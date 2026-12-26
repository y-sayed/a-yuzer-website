// Helpers for blog posts, so every page gets posts, links and dates the same way.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

// All posts, newest first. Drafts show while you work (npm run dev) but never on the live site.
export async function getPosts() {
  const posts = await getCollection('blog', (post) => import.meta.env.DEV || !post.data.draft);
  return posts.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
}

export function postUrl(post: Post) {
  return '/blog/' + post.id;
}

// 2027-01-03 -> "3 January 2027"
export function formatDate(date: Date) {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Roughly how long a post takes to read, at about 200 words a minute.
export function readingTime(post: Post) {
  const words = (post.body ?? '').split(/\s+/).filter((word) => word !== '').length;
  const minutes = Math.max(1, Math.round(words / 200));
  return minutes + ' min read';
}

// The short summary used on cards and in Google: the description, or the subtitle if there isn't one.
export function postSummary(post: Post) {
  return post.data.description ?? post.data.subtitle;
}
