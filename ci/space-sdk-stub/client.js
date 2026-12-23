export const spaceQueryClient = null;
export function SafeAreaTopScrim() { return null; }
export function createActionClient() {
  return new Proxy({}, { get: () => async () => { throw new Error("CI stub"); } });
}
