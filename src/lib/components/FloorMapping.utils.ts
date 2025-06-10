// FloorMapping.utils.ts

/**
 * Parses a floor notation string into an array of labels.
 * 
 * The notation can include:
 * - Ranges (e.g., "1-5" or "A1-A5") to generate sequential labels.
 * - Empty ranges (e.g., "*1-5") to generate empty strings for each step in the range.
 * - Empty placeholders (e.g., "**3") to generate a specific number of empty strings.
 * - Single labels (e.g., "G", "L1").
 * - Empty labels (e.g., "*").
 * 
 * @param notation - The floor notation string to parse.
 * @returns An array of parsed labels.
 * @throws An error if the notation contains invalid parts or ranges.
 */
export function parseFloorNotation(notation: string): string[] {
	const result: string[] = [];

	function expandLabelRange(start: string, end: string, emitEmpty: boolean): string[] {
		const pattern = /^([A-Z]*)(\d+)([A-Z]*)$/;

		const startMatch = start.match(pattern);
		const endMatch = end.match(pattern);

		if (
			!startMatch || !endMatch ||
			startMatch[1] !== endMatch[1] ||
			startMatch[3] !== endMatch[3]
		) {
			throw new Error(`Invalid range: ${start}-${end} (prefix/suffix mismatch)`);
		}

		const prefix = startMatch[1];
		const suffix = startMatch[3];
		const startNum = parseInt(startMatch[2], 10);
		const endNum = parseInt(endMatch[2], 10);
		const step = startNum <= endNum ? 1 : -1;

		const range: string[] = [];
		for (let i = startNum; step > 0 ? i <= endNum : i >= endNum; i += step) {
			range.push(emitEmpty ? '' : `${prefix}${i}${suffix}`);
		}

		return range;
	}

	const parts = notation
		.split(',')
		.map((part) => part.trim().toUpperCase())
		.filter(Boolean);

	for (const part of parts) {
		// **D
		if (/^\*\*\d+$/.test(part)) {
			const count = parseInt(part.slice(2), 10);
			if (count <= 0) throw new Error(`Invalid ** count: ${part}`);
			result.push(...Array(count).fill(''));
			continue;
		}

		// *X-Y
		if (/^\*([A-Z]*\d+[A-Z]*)-([A-Z]*\d+[A-Z]*)$/.test(part)) {
			const [_, start, end] = part.match(/^\*([A-Z]*\d+[A-Z]*)-([A-Z]*\d+[A-Z]*)$/)!;
			result.push(...expandLabelRange(start, end, true));
			continue;
		}

		// X-Y
		if (/^([A-Z]*\d+[A-Z]*)-([A-Z]*\d+[A-Z]*)$/.test(part)) {
			const [_, start, end] = part.match(/^([A-Z]*\d+[A-Z]*)-([A-Z]*\d+[A-Z]*)$/)!;
			result.push(...expandLabelRange(start, end, false));
			continue;
		}

		// * or *LABEL
		if (part.startsWith('*')) {
			const label = part.slice(1);
			if (label === '' || /^[A-Z0-9]+$/.test(label)) {
				result.push('');
			} else {
				throw new Error(`Invalid label in: ${part}`);
			}
			continue;
		}

		// LABEL
		if (/^[A-Z0-9]+$/.test(part)) {
			result.push(part);
			continue;
		}

		throw new Error(`Invalid part: ${part}`);
	}

	return result;
}

/**
 * Converts an array of labels into a compact floor notation string.
 * 
 * The function:
 * - Compresses sequential labels into ranges (e.g., "1,2,3" becomes "1-3").
 * - Compresses consecutive empty strings into a placeholder (e.g., "**3").
 * - Handles single labels and empty strings appropriately.
 * 
 * @param labels - The array of labels to convert.
 * @returns A compact floor notation string.
 */
export function labelsToNotation(labels: string[]): string {
	// Remove trailing empty strings
	while (labels.length > 0 && labels[labels.length - 1] === '') {
		labels.pop();
	}

	const SKIP_KEY = '*';
	const SKIP_RANGE_KEY = '**';
	const labelRegex = /^([A-Z]*)(\d+)([A-Z]*)$/;

	const result: string[] = [];

	let emptyCount = 0;
	let rangeStart: string | null = null;
	let rangeEnd: string | null = null;
	let rangeDir: number | null = null;

	function flushEmpty() {
		if (emptyCount === 1) {
			result.push(SKIP_KEY);
		} else if (emptyCount > 1) {
			result.push(`${SKIP_RANGE_KEY}${emptyCount}`);
		}
		emptyCount = 0;
	}

	function flushRange() {
		if (!rangeStart) return;
		if (rangeEnd && rangeStart !== rangeEnd) {
			result.push(`${rangeStart}-${rangeEnd}`);
		} else {
			result.push(rangeStart);
		}
		rangeStart = null;
		rangeEnd = null;
		rangeDir = null;
	}

	function tryExtend(label: string): boolean {
		const match = label.match(labelRegex);
		if (!match) return false;
		const [_, prefix, number, suffix] = match;
		const currentNum = parseInt(number, 10);

		if (!rangeStart) {
			rangeStart = label;
			rangeEnd = null;
			rangeDir = null;
			return true;
		}

		const last = rangeEnd ?? rangeStart;
		const lastMatch = last.match(labelRegex);
		if (
			!lastMatch ||
			lastMatch[1] !== prefix ||
			lastMatch[3] !== suffix
		) return false;

		const lastNum = parseInt(lastMatch[2], 10);
		const diff = currentNum - lastNum;

		if (Math.abs(diff) !== 1) return false;

		if (rangeDir === null) {
			rangeDir = diff;
			rangeEnd = label;
			return true;
		}

		if (diff === rangeDir) {
			rangeEnd = label;
			return true;
		}

		return false;
	}

	for (const label of labels) {
		if (label === '') {
			flushRange();
			emptyCount++;
		} else {
			flushEmpty();
			if (!tryExtend(label)) {
				flushRange();
				rangeStart = label;
			}
		}
	}
	flushEmpty();
	flushRange();

	return result.join(',');
}
