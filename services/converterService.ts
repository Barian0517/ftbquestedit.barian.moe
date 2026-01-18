import { Chapter, Quest } from "../types";

// Helper to strictly ensure a value is a string, preventing mixed-type lists
const forceString = (val: any): string => {
    if (val === null || val === undefined) return "";
    return String(val);
};

// Sanitizer to enforce schema consistency (fixing mixed list types)
const sanitizeQuest = (q: Quest) => {
    // 1. Force ID to string (handles IDs that look like numbers)
    if (q.id !== undefined) q.id = forceString(q.id);

    // 2. Force dependencies to list of strings
    if (q.dependencies && Array.isArray(q.dependencies)) {
        q.dependencies = q.dependencies.map(forceString);
    }

    // 3. Force description to list of strings
    if (q.description && Array.isArray(q.description)) {
        q.description = q.description.map(forceString);
    }
    
    // 4. Force string lists in rewards/tasks if applicable (e.g. tags)
    // (Most tasks/rewards are objects, so this is less likely to be an issue unless custom properties exist)
};

export const convertTo1_21 = (chapter: Chapter): any => {
  const deepClone = JSON.parse(JSON.stringify(chapter));

  const convertItem = (item: any) => {
    if (!item) return item;
    
    // Case: String "minecraft:stone" -> { id: "minecraft:stone", count: 1 }
    if (typeof item === 'string') {
      return { id: item, count: 1 };
    }

    // Case: Object
    if (typeof item === 'object') {
      const newItem = { ...item };
      
      // Fix Count -> count
      if (newItem.Count !== undefined) {
        newItem.count = newItem.Count;
        delete newItem.Count;
      } else if (newItem.count === undefined) {
        // Default to 1 if no count exists
        newItem.count = 1;
      }

      // Ensure count is a number (safeguard against NaN)
      const parsedCount = Number(newItem.count);
      newItem.count = isNaN(parsedCount) ? 1 : parsedCount;

      return newItem;
    }
    return item;
  };

  const processQuest = (q: Quest) => {
    sanitizeQuest(q); // Apply sanitization

    // Process Tasks
    if (q.tasks) {
      q.tasks = q.tasks.map((t: any) => {
        if (t.type === 'item' && t.item) {
          t.item = convertItem(t.item);
        }
        return t;
      });
    }

    // Process Rewards
    if (q.rewards) {
      q.rewards = q.rewards.map((r: any) => {
        if (r.type === 'item' && r.item) {
          r.item = convertItem(r.item);
        }
        return r;
      });
    }
    
    // Process Icon
    if (q.icon) {
        q.icon = convertItem(q.icon);
    }
  };

  deepClone.quests.forEach(processQuest);
  delete deepClone.filename;
  
  return deepClone;
};

export const convertTo1_20 = (chapter: Chapter): any => {
  const deepClone = JSON.parse(JSON.stringify(chapter));

  const convertItem = (item: any) => {
    if (!item) return item;

    // Case: Object { id: "...", count: 1 }
    if (typeof item === 'object' && item.id) {
        // Optimization: If count is 1 and no NBT/tag, convert to simple string for 1.20
        if (item.count === 1 && Object.keys(item).length <= 2 && !item.tag && !item.nbt) {
            return item.id;
        }

        const newItem = { ...item };
        
        // Fix count -> Count
        if (newItem.count !== undefined) {
            newItem.Count = newItem.count;
            delete newItem.count;
        }

        // Ensure Count is a number
        if (newItem.Count !== undefined) {
            const parsedCount = Number(newItem.Count);
            newItem.Count = isNaN(parsedCount) ? 1 : parsedCount;
        }
        
        return newItem;
    }

    return item;
  };

  const processQuest = (q: Quest) => {
    sanitizeQuest(q); // Apply sanitization

    // Process Tasks
    if (q.tasks) {
      q.tasks = q.tasks.map((t: any) => {
        if (t.type === 'item' && t.item) {
          t.item = convertItem(t.item);
        }
        return t;
      });
    }

    // Process Rewards
    if (q.rewards) {
      q.rewards = q.rewards.map((r: any) => {
        if (r.type === 'item' && r.item) {
          r.item = convertItem(r.item);
        }
        return r;
      });
    }
    
    // Process Icon
    if (q.icon) {
         if (typeof q.icon === 'object' && q.icon.count === 1 && !q.icon.tag) {
             q.icon = q.icon.id;
         } else {
             q.icon = convertItem(q.icon);
         }
    }
  };

  deepClone.quests.forEach(processQuest);
  delete deepClone.filename;

  return deepClone;
};
