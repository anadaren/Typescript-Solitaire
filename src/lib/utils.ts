export function shuffleArray<T>(array: T[]): void {
  // Fisher-Yates shuffle algorithm
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

export function exhaustiveGuard(_value: never): never {
  throw new Error('Error! This should never happen. Unexpected value: ${JSON.stringify(_value)}');
}
