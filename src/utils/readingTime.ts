const WORDS_PER_MINUTE = 220;

/** Estimated reading time in whole minutes (minimum 1) for a Markdown/MDX body. */
export function readingTime(body: string = ''): number {
	const text = body
		.replace(/```[\s\S]*?```/g, ' ') // fenced code: skimmed, not read word by word
		.replace(/^(import|export)\s.*$/gm, ' ') // MDX imports/exports
		.replace(/<[^>]+>/g, ' ') // HTML/JSX tags
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1'); // links and images: keep the label
	const words = text.split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
