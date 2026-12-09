import type { CollectionEntry } from 'astro:content';

/** URL-safe slug for a tag: "System Design" -> "system-design". */
export function tagSlug(tag: string): string {
	return tag
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export function tagHref(tag: string): string {
	return `/tags/${tagSlug(tag)}/`;
}

/** Every tag in use, grouped by slug, with its posts newest first. Sorted by post count, then name. */
export function collectTags(posts: CollectionEntry<'blog'>[]) {
	const bySlug = new Map<
		string,
		{ name: string; slug: string; posts: CollectionEntry<'blog'>[] }
	>();
	for (const post of posts) {
		for (const name of post.data.tags) {
			const slug = tagSlug(name);
			if (!slug) continue;
			const entry = bySlug.get(slug) ?? { name, slug, posts: [] };
			entry.posts.push(post);
			bySlug.set(slug, entry);
		}
	}
	const tags = [...bySlug.values()];
	for (const tag of tags) {
		tag.posts.sort(
			(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
		);
	}
	return tags.sort(
		(a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name),
	);
}
