/**
 * Calculate next difficulty based on previous blocks
 */
export function calculateNextDifficulty(
  currentDifficulty: number,
  expectedTime: number,
  actualTime: number,
  adjustmentInterval: number
): number {
  // Limit adjustment to prevent large swings
  const maxAdjustment = 4;
  const minAdjustment = 0.25;
  
  let adjustment = expectedTime / actualTime;
  adjustment = Math.max(minAdjustment, Math.min(maxAdjustment, adjustment));
  
  const newDifficulty = currentDifficulty * adjustment;
  
  // Ensure difficulty stays in reasonable bounds
  const minDifficulty = 0.00000001;
  const maxDifficulty = Number.MAX_SAFE_INTEGER / 1000;
  
  return Math.max(minDifficulty, Math.min(maxDifficulty, newDifficulty));
}

/**
 * Calculate block reward with halving
 */
export function calculateBlockReward(
  height: number,
  initialReward: number,
  halvingInterval: number
): number {
  const halvings = Math.floor(height / halvingInterval);
  
  // After 64 halvings, reward is essentially 0
  if (halvings >= 64) {
    return 0;
  }
  
  return initialReward / Math.pow(2, halvings);
}

/**
 * Check if block hash meets difficulty target
 */
export function meetsTarget(hash: string, difficulty: number): boolean {
  // Convert hash to number (first 13 hex chars for precision)
  const hashValue = parseInt(hash.substring(0, 13), 16);
  
  // Calculate target from difficulty
  // Higher difficulty = lower target = harder to find
  const target = (0xFFFFFFFFFFFFFF / difficulty);
  
  return hashValue < target;
}

/**
 * Estimate network hashrate from difficulty and block time
 */
export function estimateHashrate(difficulty: number, blockTime: number): number {
  // Approximate hashes needed to find a block
  const hashesPerBlock = difficulty * Math.pow(2, 32);
  
  // Hashrate = hashes per block / block time
  return hashesPerBlock / blockTime;
}
