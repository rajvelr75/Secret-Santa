import { describe, it, expect } from "vitest";

// Simplified derangement algorithm for testing
const derange = (members) => {
  const ids = members.map((p) => p.uid ?? p.id);
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const receivers = [...ids];
    for (let i = receivers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
    }
    const valid = ids.every((id, index) => id !== receivers[index]);
    if (valid) {
      return ids.map((giver, index) => ({ giver, receiver: receivers[index] }));
    }
  }
  throw new Error("Unable to generate a valid draw.");
};

describe("Derangement Algorithm", () => {
  it("should generate valid derangement for 2 members", () => {
    const members = [{ uid: "user1" }, { uid: "user2" }];
    const pairs = derange(members);
    expect(pairs).toHaveLength(2);
    expect(pairs[0].giver).not.toBe(pairs[0].receiver);
    expect(pairs[1].giver).not.toBe(pairs[1].receiver);
    expect(pairs[0].giver).toBe(pairs[1].receiver);
    expect(pairs[1].giver).toBe(pairs[0].receiver);
  });

  it("should generate valid derangement for 3 members", () => {
    const members = [{ uid: "user1" }, { uid: "user2" }, { uid: "user3" }];
    const pairs = derange(members);
    expect(pairs).toHaveLength(3);
    pairs.forEach((pair) => {
      expect(pair.giver).not.toBe(pair.receiver);
    });
    const givers = pairs.map((p) => p.giver);
    const receivers = pairs.map((p) => p.receiver);
    expect(new Set(givers).size).toBe(3);
    expect(new Set(receivers).size).toBe(3);
  });

  it("should ensure no one gets themselves", () => {
    const members = [
      { uid: "user1" },
      { uid: "user2" },
      { uid: "user3" },
      { uid: "user4" },
    ];
    const pairs = derange(members);
    pairs.forEach((pair) => {
      expect(pair.giver).not.toBe(pair.receiver);
    });
  });

  it("should fail for 1 member", () => {
    const members = [{ uid: "user1" }];
    expect(() => derange(members)).toThrow();
  });
});

