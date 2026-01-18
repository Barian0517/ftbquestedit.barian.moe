/**
 * A simplified SNBT parser for FTB Quests.
 * Note: A full SNBT parser is complex. This handles the subset typically used in FTB Quests.
 */

// Helper to sanitize SNBT string to valid JSON string where possible
const sanitizeKey = (str: string) => {
  // Quote keys:  id: -> "id":
  return str.replace(/([{,]\s*)(\w+):/g, '$1"$2":');
};

const removeTypeSuffixes = (str: string) => {
  // 10L -> 10, 5b -> 5, 2.0d -> 2.0
  // Caution: This regex is simplified.
  return str.replace(/: (-?\d+)[Lbs]/g, ': $1').replace(/: (-?\d+\.\d+)[df]/g, ': $1');
};

export const parseSNBT = (snbt: string): any => {
  try {
    // 1. Remove Comments
    let clean = snbt.replace(/#.*/g, '');
    
    // 2. Simplistic Tokenizer/Parser approach needed because Regex is too fragile for nested structures
    // For this demo, we will use a "Best Effort" Regex replacement to make it JSON-compatible.
    // In a production app, use a proper recursive descent parser.
    
    clean = clean.replace(/\\"/g, "__QUOTE__"); // Protect escaped quotes
    
    // Wrap unquoted string values (basic alphanumeric) in quotes
    // e.g. type: item -> type: "item"
    // This is very risky with regex, so we will assume the user provides relatively standard FTB files.
    
    // Fallback: A manual minimal recursive parser for SNBT structure
    return parseSNBTRecursive(snbt);
  } catch (e) {
    console.error("SNBT Parse Error", e);
    throw new Error("Failed to parse SNBT file. Ensure it is a valid FTB Quest file.");
  }
};

// A simple recursive parser
function parseSNBTRecursive(input: string) {
  let i = 0;
  input = input.trim();

  const skipWhitespace = () => {
    while (i < input.length && /\s/.test(input[i])) i++;
  };

  const parseValue = (): any => {
    skipWhitespace();
    if (i >= input.length) return null;

    const char = input[i];

    if (char === '{') return parseObject();
    if (char === '[') return parseList();
    if (char === '"' || char === "'") return parseString();
    
    // Boolean
    if (input.startsWith('true', i)) { i += 4; return true; }
    if (input.startsWith('false', i)) { i += 5; return false; }

    // Numbers (simplified, handles Hex 0xFF, suffixes L, b, d, f)
    if (/-|\d/.test(char)) return parseNumber();

    // Unquoted String / Enum
    return parseUnquotedString();
  };

  const parseObject = () => {
    const obj: any = {};
    i++; // skip {
    skipWhitespace();
    while (i < input.length && input[i] !== '}') {
      const key = parseUnquotedKey();
      skipWhitespace();
      if (input[i] === ':') i++;
      const value = parseValue();
      obj[key] = value;
      skipWhitespace();
      if (input[i] === ',') i++;
      skipWhitespace();
    }
    i++; // skip }
    return obj;
  };

  const parseList = () => {
    const arr: any[] = [];
    i++; // skip [
    skipWhitespace();
    while (i < input.length && input[i] !== ']') {
      arr.push(parseValue());
      skipWhitespace();
      if (input[i] === ',') i++;
      skipWhitespace();
    }
    i++; // skip ]
    return arr;
  };

  const parseString = () => {
    const quote = input[i];
    i++;
    let start = i;
    while (i < input.length && input[i] !== quote) {
      if (input[i] === '\\') i++; // skip escaped
      i++;
    }
    const val = input.substring(start, i).replace(/\\"/g, '"');
    i++; // skip closing quote
    return val;
  };

  const parseUnquotedKey = () => {
    skipWhitespace();
    const start = i;
    while (i < input.length && /[\w\d_]/.test(input[i])) i++;
    return input.substring(start, i);
  };

  const parseUnquotedString = () => {
    const start = i;
    // Read until special char or whitespace
    while (i < input.length && !/[\s,:\]\}]/.test(input[i])) i++;
    return input.substring(start, i);
  };

  const parseNumber = () => {
    const start = i;
    while (i < input.length && /[\d\w.\-+]/.test(input[i])) i++;
    let valStr = input.substring(start, i);
    
    // Remove type suffixes
    if (/[Lbsfd]$/.test(valStr)) valStr = valStr.slice(0, -1);
    
    // Handle Hex
    if (valStr.startsWith('0x')) return parseInt(valStr, 16);
    
    const num = Number(valStr);
    return isNaN(num) ? valStr : num; // Fallback to string if not a number
  };

  return parseValue();
}

export const stringifySNBT = (data: any, depth = 0): string => {
  const indent = '  '.repeat(depth);
  
  if (data === null || data === undefined) return 'null';
  if (typeof data === 'boolean') return data ? 'true' : 'false';
  if (typeof data === 'number') {
    // Basic heuristic for suffixes
    if (Number.isInteger(data) && data > 2147483647) return `${data}L`;
    return data.toString();
  }
  if (typeof data === 'string') {
    // If string contains special chars, quote it. Otherwise unquoted is preferred in simple SNBT, but quoted is safer.
    // FTB often uses quotes for strings with spaces.
    if (!/^[\w\d_]+$/.test(data)) {
      return `"${data.replace(/"/g, '\\"')}"`;
    }
    return data; // Return unquoted if simple
  }
  
  if (Array.isArray(data)) {
    if (data.length === 0) return '[]';
    const items = data.map(d => stringifySNBT(d, depth + 1)).join(`, \n${indent}  `);
    return `[\n${indent}  ${items}\n${indent}]`;
  }
  
  if (typeof data === 'object') {
    const keys = Object.keys(data);
    if (keys.length === 0) return '{}';
    
    // Specific order often preferred: id, x, y, ...
    const sortedKeys = keys.sort((a, b) => {
        const priority = ['id', 'x', 'y', 'shape', 'title', 'subtitle', 'description', 'tasks', 'rewards'];
        const idxA = priority.indexOf(a);
        const idxB = priority.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b);
    });

    const fields = sortedKeys.map(key => {
        return `${indent}  ${key}: ${stringifySNBT(data[key], depth + 1)}`;
    }).join('\n');
    
    return `{\n${fields}\n${indent}}`;
  }
  
  return '';
};