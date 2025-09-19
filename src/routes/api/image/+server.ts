// src/routes/api/file/+server.ts
import type { RequestHandler } from './$types';
import fs from 'fs/promises';
import path from 'path';

/**
 * Maximum file size allowed (bytes). Default 20 MiB.
 * Set MAX_FILE_SIZE_BYTES in your server env to override.
 */
const MAX_FILE_SIZE = 20 * 1024 * 1024;

/**
 * Minimal mime mapping for common image types. Extend if needed.
 */
const MIME_BY_EXT: Record<string, string> = {
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.bmp': 'image/bmp',
	'.ico': 'image/x-icon'
};

/**
 * GET handler: ?path=<relative-path-inside-base>
 * Example: GET /api/file?path=avatars/user1.png
 */
export const GET: RequestHandler = async ({ url }) => {
	try {
		const requested = url.searchParams.get('path');
		if (!requested) {
			return jsonError('Missing `path` query parameter', 400);
		}

		const fullPath = path.resolve(requested);

		// Check file exists and is a file
		let stat;
		try {
			stat = await fs.stat(fullPath);
		} catch (err) {
			console.log(err);
			return jsonError('File not found', 404);
		}
		if (!stat.isFile()) {
			return jsonError('Not a file', 400);
		}

		if (stat.size > MAX_FILE_SIZE) {
			return jsonError(`File too large (limit ${MAX_FILE_SIZE} bytes)`, 413);
		}

		// Read file
		const buf = await fs.readFile(fullPath);
		const ext = path.extname(fullPath).toLowerCase();
		const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
		const base64 = buf.toString('base64');
		const dataUrl = `data:${mime};base64,${base64}`;

		return new Response(JSON.stringify({ dataUrl, mime, size: buf.byteLength }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (err) {
		console.error('file route error', err);
		return jsonError('Internal server error', 500);
	}
};

/** Helper to return JSON error */
function jsonError(message: string, status = 400) {
	return new Response(JSON.stringify({ error: message }), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}
