/**
 * QuarkV Error Handling
 * Comprehensive error types with detailed context
 */

// ============================================================================
// Base Error
// ============================================================================

/**
 * Base class for all QuarkV errors
 */
export class QuarkVError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "QuarkVError";
		Object.setPrototypeOf(this, QuarkVError.prototype);
	}
}

// ============================================================================
// Syntax Errors
// ============================================================================

/**
 * Syntax error with position information
 */
export class QuarkVSyntaxError extends QuarkVError {
	public readonly line: number;
	public readonly column: number;
	public readonly context: string;

	constructor(message: string, line: number, column: number, context: string) {
		const fullMessage = `${message} at line ${line}, column ${column}\n\n${context}`;
		super(fullMessage);
		this.name = "QuarkVSyntaxError";
		this.line = line;
		this.column = column;
		this.context = context;
		Object.setPrototypeOf(this, QuarkVSyntaxError.prototype);
	}

	/**
	 * Creates context snippet showing error location
	 */
	static createContext(input: string, position: number, lineCount = 3): string {
		const lines = input.split("\n");
		let currentPos = 0;
		let errorLine = 0;
		let errorColumn = 0;

		// Find line and column
		for (let i = 0; i < lines.length; i++) {
			const lineLength = lines[i]?.length ?? 0;
			if (currentPos + lineLength >= position) {
				errorLine = i;
				errorColumn = position - currentPos;
				break;
			}
			currentPos += lineLength + 1; // +1 for newline
		}

		// Build context with surrounding lines
		const startLine = Math.max(0, errorLine - Math.floor(lineCount / 2));
		const endLine = Math.min(lines.length - 1, errorLine + Math.floor(lineCount / 2));

		const contextLines: string[] = [];
		for (let i = startLine; i <= endLine; i++) {
			const lineNum = String(i + 1).padStart(4, " ");
			const prefix = i === errorLine ? ">" : " ";
			const line = lines[i] ?? "";
			contextLines.push(`${prefix} ${lineNum} | ${line}`);

			// Add pointer to exact column
			if (i === errorLine) {
				const pointer = `${" ".repeat(8 + errorColumn)}^`;
				contextLines.push(pointer);
			}
		}

		return contextLines.join("\n");
	}
}

// ============================================================================
// Depth Error
// ============================================================================

/**
 * Error thrown when maximum nesting depth is exceeded
 */
export class QuarkVDepthError extends QuarkVSyntaxError {
	public readonly maxDepth: number;
	public readonly currentDepth: number;

	constructor(
		maxDepth: number,
		currentDepth: number,
		line: number,
		column: number,
		context: string
	) {
		const message = `Maximum nesting depth of ${maxDepth} exceeded (current: ${currentDepth})`;
		super(message, line, column, context);
		this.name = "QuarkVDepthError";
		this.maxDepth = maxDepth;
		this.currentDepth = currentDepth;
		Object.setPrototypeOf(this, QuarkVDepthError.prototype);
	}
}

// ============================================================================
// Validation Errors
// ============================================================================

/**
 * Schema validation error with path to invalid value
 */
export class QuarkVValidationError extends QuarkVError {
	public readonly path: string; // JSON pointer format: /users/0/name
	public readonly expected: string;
	public readonly actual: unknown;

	constructor(message: string, path: string, expected: string, actual: unknown) {
		const fullMessage = `${message}\n  Path: ${path}\n  Expected: ${expected}\n  Actual: ${JSON.stringify(actual)}`;
		super(fullMessage);
		this.name = "QuarkVValidationError";
		this.path = path;
		this.expected = expected;
		this.actual = actual;
		Object.setPrototypeOf(this, QuarkVValidationError.prototype);
	}

	/**
	 * Creates validation error with formatted path
	 */
	static create(path: string[], expected: string, actual: unknown): QuarkVValidationError {
		const jsonPointerPath = `/${path.join("/")}`;
		const message = `Validation failed at ${jsonPointerPath}`;
		return new QuarkVValidationError(message, jsonPointerPath, expected, actual);
	}
}
