import { blogPosts } from '$redesign/landing-content.js';

/** @type {import('./$types').EntryGenerator} */
export function entries() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export const prerender = true;
